import { SimulationSnapshot } from '@/engine/types';
import { makePinKey } from '@/engine/netlist';
import { getPartDefinition } from '@/parts/registry';
import { Diagnostic, PartInstance, WireInstance } from '@/parts/types';
import { runGlobalCheckerRules } from './globalRules';

export function runSmartChecker(
  parts: PartInstance[],
  wires: WireInstance[],
  snapshot: SimulationSnapshot
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const connectedSet = new Set<string>();
  for (const w of wires) {
    connectedSet.add(makePinKey(w.from.partInstanceId, w.from.pinId));
    connectedSet.add(makePinKey(w.to.partInstanceId, w.to.pinId));
  }
  for (const link of snapshot.netInfo.seatedLinks ?? []) {
    connectedSet.add(makePinKey(link.from.partInstanceId, link.from.pinId));
    connectedSet.add(makePinKey(link.to.partInstanceId, link.to.pinId));
  }

  // Run topology-level global rules
  diagnostics.push(...runGlobalCheckerRules(parts, wires, snapshot));

  // Run each part's self-contained plugin checker rules
  for (const part of parts) {
    const def = getPartDefinition(part.partId);
    if (!def?.checkerRules || def.checkerRules.length === 0) continue;

    const pinNetMap: Record<string, string> = {};
    const connectedPins: Record<string, boolean> = {};
    for (const pin of def.pins) {
      const key = makePinKey(part.instanceId, pin.id);
      pinNetMap[pin.id] = snapshot.netInfo.pinKeyToNet[key] ?? '0';
      connectedPins[pin.id] = connectedSet.has(key);
    }

    const runtime = snapshot.partStates[part.instanceId] ?? {
      pinVoltages: {},
      pinCurrents: {},
      powerWatts: 0,
      simTimeSec: 0,
    };

    for (const rule of def.checkerRules) {
      diagnostics.push(
        ...rule({
          instance: part,
          definition: def,
          pinNetMap,
          connectedPins,
          runtime,
          allParts: parts,
          allWires: wires,
          netInfo: snapshot.netInfo,
          getPartDefinitionById: getPartDefinition,
        })
      );
    }
  }

  // Deduplicate by ID and sort errors first
  const byId = new Map<string, Diagnostic>();
  for (const d of diagnostics) {
    if (!byId.has(d.id)) byId.set(d.id, d);
  }
  const rank = { error: 0, warning: 1, info: 2 };
  return Array.from(byId.values()).sort((a, b) => rank[a.severity] - rank[b.severity]);
}
