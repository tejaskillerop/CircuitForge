import { getPartDefinition } from '@/parts/registry';
import {
  computeBreadboardSeatings,
  getAllBreadboardBusGroups,
  isBreadboardPartId,
  normalizeLegacyBreadboardPinId,
} from '@/parts/definitions/breadboard';
import { BreadboardSeatLink, CircuitNetInfo, PartInstance, WireEndpoint, WireInstance } from '@/parts/types';

export function makePinKey(partInstanceId: string, pinId: string): string {
  return `${partInstanceId}:${pinId}`;
}

export function buildCircuitNetlist(
  parts: PartInstance[],
  wires: WireInstance[]
): CircuitNetInfo {
  const parent = new Map<string, string>();
  const partMap = new Map(parts.map((p) => [p.instanceId, p]));

  const find = (k: string): string => {
    const p = parent.get(k);
    if (!p || p === k) {
      parent.set(k, k);
      return k;
    }
    const root = find(p);
    parent.set(k, root);
    return root;
  };

  const union = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) {
      parent.set(rb, ra);
    }
  };

  // Register every pin on every part
  for (const part of parts) {
    const def = getPartDefinition(part.partId);
    if (!def) continue;
    for (const pin of def.pins) {
      find(makePinKey(part.instanceId, pin.id));
    }

    // Merge internal breadboard strips & rails into canonical nets (O(pins), zero parasitic drop)
    if (isBreadboardPartId(part.partId)) {
      const busGroups = getAllBreadboardBusGroups(part);
      for (const group of busGroups) {
        if (group.pinIds.length < 2) continue;
        const headKey = makePinKey(part.instanceId, group.pinIds[0]);
        for (let i = 1; i < group.pinIds.length; i++) {
          union(headKey, makePinKey(part.instanceId, group.pinIds[i]));
        }
      }
    }
  }

  // Merge components plugged straight into breadboard holes
  const seatings = computeBreadboardSeatings(parts, getPartDefinition);
  const seatedLinks: BreadboardSeatLink[] = seatings.map((s) => ({
    from: { partInstanceId: s.partInstanceId, pinId: s.pinId },
    to: { partInstanceId: s.boardInstanceId, pinId: s.holeId },
  }));
  for (const s of seatedLinks) {
    union(
      makePinKey(s.from.partInstanceId, s.from.pinId),
      makePinKey(s.to.partInstanceId, s.to.pinId)
    );
  }

  // Merge connected pins via wires (with legacy breadboard pin normalization)
  for (const wire of wires) {
    const fromPart = partMap.get(wire.from.partInstanceId);
    const toPart = partMap.get(wire.to.partInstanceId);
    const fromPinId = normalizeLegacyBreadboardPinId(fromPart?.partId ?? '', wire.from.pinId);
    const toPinId = normalizeLegacyBreadboardPinId(toPart?.partId ?? '', wire.to.pinId);
    const k1 = makePinKey(wire.from.partInstanceId, fromPinId);
    const k2 = makePinKey(wire.to.partInstanceId, toPinId);
    union(k1, k2);
  }

  // Group into canonical net IDs
  const rootToNetId = new Map<string, string>();
  const pinKeyToNet: Record<string, string> = {};
  const netToEndpoints: Record<string, WireEndpoint[]> = {};
  let nextNetIdx = 1;

  for (const part of parts) {
    const def = getPartDefinition(part.partId);
    if (!def) continue;
    for (const pin of def.pins) {
      const key = makePinKey(part.instanceId, pin.id);
      const root = find(key);
      let netId = rootToNetId.get(root);
      if (!netId) {
        netId = `net_${nextNetIdx++}`;
        rootToNetId.set(root, netId);
        netToEndpoints[netId] = [];
      }
      pinKeyToNet[key] = netId;
      netToEndpoints[netId].push({ partInstanceId: part.instanceId, pinId: pin.id });
    }
  }

  const externalPinKeys = new Set<string>();
  for (const s of seatedLinks) {
    externalPinKeys.add(makePinKey(s.from.partInstanceId, s.from.pinId));
    externalPinKeys.add(makePinKey(s.to.partInstanceId, s.to.pinId));
  }
  for (const w of wires) {
    const fromPart = partMap.get(w.from.partInstanceId);
    const toPart = partMap.get(w.to.partInstanceId);
    externalPinKeys.add(makePinKey(w.from.partInstanceId, normalizeLegacyBreadboardPinId(fromPart?.partId ?? '', w.from.pinId)));
    externalPinKeys.add(makePinKey(w.to.partInstanceId, normalizeLegacyBreadboardPinId(toPart?.partId ?? '', w.to.pinId)));
  }

  const externallyConnectedNets = new Set<string>();
  for (const pk of externalPinKeys) {
    const nid = pinKeyToNet[pk];
    if (nid) externallyConnectedNets.add(nid);
  }

  // Determine ground reference net:
  // 1. Prefer any explicit ground-part or ground-type pin connected externally
  // 2. Fallback to the negative/ground terminal of the first wired power source so floating battery loops still solve accurately
  let explicitGroundNet: string | null = null;
  let fallbackGroundNet: string | null = null;

  for (const part of parts) {
    const def = getPartDefinition(part.partId);
    if (!def) continue;
    for (const pin of def.pins) {
      const netId = pinKeyToNet[makePinKey(part.instanceId, pin.id)];
      if (!netId) continue;
      const isExternallyTouched = externallyConnectedNets.has(netId);

      if (def.id === 'ground' && isExternallyTouched) {
        explicitGroundNet = netId;
        break;
      }
      if (pin.electricalType === 'ground' && !explicitGroundNet && isExternallyTouched) {
        if (def.category !== 'power') {
          explicitGroundNet = netId;
        } else if (!isBreadboardPartId(def.id) && !fallbackGroundNet) {
          fallbackGroundNet = netId;
        }
      }
    }
    if (explicitGroundNet) break;
  }

  // If there's an explicit Ground part wired to nothing or only 1 pin, still mark explicit ground presence
  const hasExplicitGround = parts.some((p) => {
    const def = getPartDefinition(p.partId);
    if (!def) return false;
    return def.id === 'ground' || def.pins.some((pin) => pin.electricalType === 'ground' && def.category === 'brain');
  });

  const groundNetId = explicitGroundNet ?? fallbackGroundNet;

  if (groundNetId) {
    // Remap groundNetId -> '0' for canonical MNA reference node
    const oldEndpoints = netToEndpoints[groundNetId] ?? [];
    delete netToEndpoints[groundNetId];
    netToEndpoints['0'] = oldEndpoints;
    for (const [k, v] of Object.entries(pinKeyToNet)) {
      if (v === groundNetId) {
        pinKeyToNet[k] = '0';
      }
    }
    return {
      pinKeyToNet,
      netToEndpoints,
      groundNetId: '0',
      hasExplicitGround,
      seatedLinks,
    };
  }

  return {
    pinKeyToNet,
    netToEndpoints,
    groundNetId: null,
    hasExplicitGround,
    seatedLinks,
  };
}
