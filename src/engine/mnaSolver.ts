import { getPartDefinition } from '@/parts/registry';
import { getAllBreadboardBusGroups, isBreadboardPartId, normalizeLegacyBreadboardPinId } from '@/parts/definitions/breadboard';
import { MnaElement, PartInstance, PartRuntimeState, WireInstance } from '@/parts/types';
import { buildCircuitNetlist, makePinKey } from './netlist';
import { EMPTY_RUNTIME_STATE, SimulationSnapshot, WireRuntimeMetrics } from './types';
import { applyRealWorldSensorProps } from '@/utils/sensorRealWorld';

interface InstanceElements {
  instance: PartInstance;
  pinNetMap: Record<string, string>;
  elements: MnaElement[];
}

function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  if (n === 0) return [];

  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }

    if (maxVal < 1e-12) {
      return null;
    }

    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= M[i][j] * x[j];
    }
    x[i] = sum / M[i][i];
  }

  return x;
}

/**
 * Formats currents nicely for student-friendly live badges.
 */
export function formatCurrent(amps: number): string {
  const abs = Math.abs(amps);
  if (abs >= 1) return `${abs.toFixed(2)} A`;
  if (abs >= 0.001) return `${(abs * 1000).toFixed(1)} mA`;
  if (abs >= 0.000005) return `${(abs * 1_000_000).toFixed(0)} µA`;
  return '0 mA';
}

export function formatVoltage(volts: number): string {
  return `${volts.toFixed(2)} V`;
}

export function formatPower(watts: number): string {
  const abs = Math.abs(watts);
  if (abs >= 1) return `${abs.toFixed(2)} W`;
  return `${(abs * 1000).toFixed(0)} mW`;
}

export function solveCircuitDC(
  parts: PartInstance[],
  wires: WireInstance[],
  simTimeSec = 0,
  isRunning = true,
  partInternalStates?: Record<string, Record<string, unknown>>,
  realWorldMode = false
): SimulationSnapshot {
  const initialSnapshot = solveCircuitDCSinglePass(
    parts,
    wires,
    simTimeSec,
    isRunning,
    partInternalStates,
    undefined,
    realWorldMode
  );

  // If circuit includes active ICs (e.g. L293D, 555), run a second relaxation pass
  // feeding pass-1 pin voltages into behavioral IC models.
  const hasBehavioralIc = parts.some((p) => {
    const def = getPartDefinition(p.partId);
    return def?.category === 'ic' && def.id !== 'npn-transistor';
  });
  if (!hasBehavioralIc || initialSnapshot.singularMatrix) {
    return initialSnapshot;
  }

  return solveCircuitDCSinglePass(
    parts,
    wires,
    simTimeSec,
    isRunning,
    partInternalStates,
    initialSnapshot.partStates,
    realWorldMode
  );
}

function solveCircuitDCSinglePass(
  parts: PartInstance[],
  wires: WireInstance[],
  simTimeSec = 0,
  isRunning = true,
  partInternalStates?: Record<string, Record<string, unknown>>,
  seedStates?: Record<string, PartRuntimeState>,
  realWorldMode = false
): SimulationSnapshot {
  const netInfo = buildCircuitNetlist(parts, wires);
  const partStates: Record<string, PartRuntimeState> = {};

  for (const part of parts) {
    const seeded = seedStates?.[part.instanceId];
    partStates[part.instanceId] = {
      pinVoltages: seeded ? { ...seeded.pinVoltages } : {},
      pinCurrents: seeded ? { ...seeded.pinCurrents } : {},
      powerWatts: seeded?.powerWatts ?? 0,
      simTimeSec,
      internalState: partInternalStates?.[part.instanceId],
    };
  }

  if (parts.length === 0) {
    return {
      converged: true,
      singularMatrix: false,
      netInfo,
      nodeVoltages: {},
      partStates,
      wireMetrics: {},
    };
  }

  // Collect MNA elements emitted by all parts via the plugin contract
  const instanceElements: InstanceElements[] = [];
  const allElements: MnaElement[] = [];

  for (const part of parts) {
    const def = getPartDefinition(part.partId);
    if (!def?.getElectricalElements) continue;

    const effectivePart = realWorldMode
      ? applyRealWorldSensorProps(part, def, simTimeSec, true)
      : part;

    if (realWorldMode && effectivePart !== part && partStates[part.instanceId]) {
      partStates[part.instanceId].internalState = {
        ...(partStates[part.instanceId].internalState ?? {}),
        effectiveSensorProps: effectivePart.props,
      };
    }

    const pinNetMap: Record<string, string> = {};
    for (const pin of def.pins) {
      pinNetMap[pin.id] = netInfo.pinKeyToNet[makePinKey(part.instanceId, pin.id)] ?? '0';
    }

    const elements = def.getElectricalElements({
      instance: effectivePart,
      pinNetMap,
      internalNode: (suffix: string) => `int_${part.instanceId}_${suffix}`,
      runtime: partStates[part.instanceId] ?? EMPTY_RUNTIME_STATE,
      isRunning,
    });

    instanceElements.push({ instance: effectivePart, pinNetMap, elements });
    allElements.push(...elements);
  }

  // Collect non-ground node IDs
  const nodeSet = new Set<string>();
  const addNode = (n: string) => {
    if (n && n !== '0') nodeSet.add(n);
  };

  for (const el of allElements) {
    switch (el.kind) {
      case 'voltage_source':
        addNode(el.posNode);
        addNode(el.negNode);
        if (el.seriesResistance && el.seriesResistance > 0) {
          addNode(`vs_int_${el.id}`);
        }
        break;
      case 'resistor':
      case 'capacitor':
      case 'inductor':
        addNode(el.nodeA);
        addNode(el.nodeB);
        break;
      case 'diode':
        addNode(el.anodeNode);
        addNode(el.cathodeNode);
        break;
      case 'npn_transistor':
        addNode(el.baseNode);
        addNode(el.collectorNode);
        addNode(el.emitterNode);
        break;
    }
  }

  const nodeIds = Array.from(nodeSet);
  const nodeIndex = new Map<string, number>();
  nodeIds.forEach((id, idx) => nodeIndex.set(id, idx));

  const voltageSources = allElements.filter(
    (e): e is Extract<MnaElement, { kind: 'voltage_source' }> => e.kind === 'voltage_source'
  );
  const diodes = allElements.filter(
    (e): e is Extract<MnaElement, { kind: 'diode' }> => e.kind === 'diode'
  );
  const npns = allElements.filter(
    (e): e is Extract<MnaElement, { kind: 'npn_transistor' }> => e.kind === 'npn_transistor'
  );

  const numNodes = nodeIds.length;
  const numVs = voltageSources.length;
  const dim = numNodes + numVs;

  if (dim === 0) {
    return {
      converged: true,
      singularMatrix: false,
      netInfo,
      nodeVoltages: { '0': 0 },
      partStates,
      wireMetrics: {},
    };
  }

  // Iterative piecewise-linear solver for diodes & transistors
  const diodeOn = new Map<string, boolean>();
  diodes.forEach((d) => diodeOn.set(d.id, false));

  // Track NPN operating region: 'off' | 'active' | 'sat'
  const npnBaseOn = new Map<string, boolean>();
  const npnCeResistance = new Map<string, number>();
  npns.forEach((t) => {
    npnBaseOn.set(t.id, false);
    npnCeResistance.set(t.id, 1e7);
  });

  const seenStates = new Set<string>();
  let solution: number[] | null = null;
  let converged = false;
  let singularMatrix = false;

  const MAX_ITER = 32;
  for (let iter = 0; iter < MAX_ITER; iter++) {
    const A = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
    const z = new Array<number>(dim).fill(0);

    // GMIN to ground on every node for numerical conditioning on floating islands
    for (let i = 0; i < numNodes; i++) {
      A[i][i] += 1e-11;
    }

    const stampConductance = (nA: string, nB: string, g: number) => {
      const iA = nA === '0' ? -1 : (nodeIndex.get(nA) ?? -1);
      const iB = nB === '0' ? -1 : (nodeIndex.get(nB) ?? -1);
      if (iA >= 0) A[iA][iA] += g;
      if (iB >= 0) A[iB][iB] += g;
      if (iA >= 0 && iB >= 0) {
        A[iA][iB] -= g;
        A[iB][iA] -= g;
      }
    };

    const stampCurrent = (fromNode: string, toNode: string, amps: number) => {
      const iFrom = fromNode === '0' ? -1 : (nodeIndex.get(fromNode) ?? -1);
      const iTo = toNode === '0' ? -1 : (nodeIndex.get(toNode) ?? -1);
      if (iFrom >= 0) z[iFrom] -= amps;
      if (iTo >= 0) z[iTo] += amps;
    };

    // Resistors, capacitors (DC open = 10MΩ), inductors (DC short = dcResistance)
    for (const el of allElements) {
      if (el.kind === 'resistor') {
        const r = Math.max(1e-4, el.resistance);
        stampConductance(el.nodeA, el.nodeB, 1 / r);
      } else if (el.kind === 'capacitor') {
        stampConductance(el.nodeA, el.nodeB, 1e-7);
      } else if (el.kind === 'inductor') {
        const r = Math.max(0.05, el.dcResistance ?? 0.5);
        stampConductance(el.nodeA, el.nodeB, 1 / r);
      }
    }

    // Independent voltage sources (with optional series resistance via internal node)
    voltageSources.forEach((vs, k) => {
      const row = numNodes + k;
      const hasRs = Boolean(vs.seriesResistance && vs.seriesResistance > 0);
      const posTerm = hasRs ? `vs_int_${vs.id}` : vs.posNode;
      if (hasRs) {
        stampConductance(posTerm, vs.posNode, 1 / vs.seriesResistance!);
      }

      const iPos = posTerm === '0' ? -1 : (nodeIndex.get(posTerm) ?? -1);
      const iNeg = vs.negNode === '0' ? -1 : (nodeIndex.get(vs.negNode) ?? -1);

      if (iPos >= 0) {
        A[iPos][row] += 1;
        A[row][iPos] += 1;
      }
      if (iNeg >= 0) {
        A[iNeg][row] -= 1;
        A[row][iNeg] -= 1;
      }
      z[row] = vs.voltage;
    });

    // Diodes & LEDs: piecewise linear Norton companion
    for (const d of diodes) {
      if (diodeOn.get(d.id)) {
        const g = 1 / Math.max(0.05, d.onResistance);
        stampConductance(d.anodeNode, d.cathodeNode, g);
        // Inject equivalent current so V_a - V_c = Vf + I * Ron
        stampCurrent(d.cathodeNode, d.anodeNode, g * d.forwardVoltage);
      } else {
        stampConductance(d.anodeNode, d.cathodeNode, 1e-7);
      }
    }

    // NPN Transistors
    for (const t of npns) {
      const vbeOn = t.vbeOn ?? 0.7;
      if (npnBaseOn.get(t.id)) {
        const gBe = 1 / 25; // ~25Ω base-emitter junction resistance
        stampConductance(t.baseNode, t.emitterNode, gBe);
        stampCurrent(t.emitterNode, t.baseNode, gBe * vbeOn);
      } else {
        stampConductance(t.baseNode, t.emitterNode, 1e-6); // ~1MΩ base-emitter off leakage
      }
      const rCe = Math.max(1.5, npnCeResistance.get(t.id) ?? 1e7);
      stampConductance(t.collectorNode, t.emitterNode, 1 / rCe);
    }

    const x = solveLinearSystem(A, z);
    if (!x) {
      singularMatrix = true;
      break;
    }
    solution = x;

    const getV = (node: string) => {
      if (node === '0') return 0;
      const idx = nodeIndex.get(node);
      return idx === undefined ? 0 : x[idx];
    };

    let changed = false;

    for (const d of diodes) {
      const vd = getV(d.anodeNode) - getV(d.cathodeNode);
      const prev = diodeOn.get(d.id) ?? false;
      const next = prev ? vd >= d.forwardVoltage - 0.02 : vd >= d.forwardVoltage;
      if (next !== prev) {
        diodeOn.set(d.id, next);
        changed = true;
      }
    }

    for (const t of npns) {
      const vbe = getV(t.baseNode) - getV(t.emitterNode);
      const vce = Math.max(0, getV(t.collectorNode) - getV(t.emitterNode));
      const vbeOn = t.vbeOn ?? 0.7;
      const prevBase = npnBaseOn.get(t.id) ?? false;
      const nextBase = prevBase ? vbe >= vbeOn - 0.02 : vbe >= vbeOn;
      if (nextBase !== prevBase) {
        npnBaseOn.set(t.id, nextBase);
        changed = true;
      }

      if (nextBase && prevBase) {
        const ib = Math.max(0, (vbe - vbeOn) / 25);
        const beta = t.beta ?? 100;
        const icLimit = Math.max(1e-7, beta * ib);
        const rPrev = npnCeResistance.get(t.id) ?? 1e7;
        const icActual = vce / Math.max(1.5, rPrev);
        // If transistor is in saturation (vce <= 0.25V) AND actual Ic <= beta*Ib, keep low Vce_sat resistance;
        // otherwise regulate resistance so Ic approaches beta*Ib.
        let rNext = rPrev;
        if (icActual > icLimit * 1.02 || vce > 0.25) {
          rNext = Math.max(1.5, Math.min(1e7, vce / icLimit));
        }
        if (Math.abs(rNext - rPrev) / Math.max(1, rPrev) > 0.03) {
          npnCeResistance.set(t.id, rNext);
          changed = true;
        }
      } else if (!nextBase) {
        const rPrev = npnCeResistance.get(t.id) ?? 1e7;
        if (rPrev < 1e6) {
          npnCeResistance.set(t.id, 1e7);
          changed = true;
        }
      }
    }

    if (!changed) {
      converged = true;
      break;
    }

    const stateSig =
      diodes.map((d) => (diodeOn.get(d.id) ? '1' : '0')).join('') +
      '|' +
      npns.map((t) => (npnBaseOn.get(t.id) ? '1' : '0')).join('');
    if (seenStates.has(stateSig) && npns.length === 0) {
      // Avoid 2-cycle toggling on degenerate diode loops
      converged = true;
      break;
    }
    seenStates.add(stateSig);
  }

  if (singularMatrix || !solution) {
    return {
      converged: false,
      singularMatrix: true,
      errorReason:
        'A direct voltage-source short circuit or isolated floating subcircuit created an unsolvable loop.',
      netInfo,
      nodeVoltages: { '0': 0 },
      partStates,
      wireMetrics: {},
    };
  }

  const nodeVoltages: Record<string, number> = { '0': 0 };
  nodeIds.forEach((id, idx) => {
    nodeVoltages[id] = solution![idx];
  });

  const getV = (node: string) => nodeVoltages[node] ?? 0;

  // Compute pin voltages and branch currents for every part
  for (const { instance, pinNetMap, elements } of instanceElements) {
    const state = partStates[instance.instanceId];
    for (const [pinId, netId] of Object.entries(pinNetMap)) {
      state.pinVoltages[pinId] = getV(netId);
    }

    let totalPower = 0;
    const addPinCurrent = (pinId: string | undefined, ampsOutFromPin: number) => {
      if (!pinId) return;
      state.pinCurrents[pinId] = (state.pinCurrents[pinId] ?? 0) + ampsOutFromPin;
    };

    for (const el of elements) {
      if (el.kind === 'resistor') {
        const r = Math.max(1e-4, el.resistance);
        const va = getV(el.nodeA);
        const vb = getV(el.nodeB);
        const iAtoB = (va - vb) / r; // flows from nodeA -> nodeB inside resistor
        // Positive pinCurrent = current leaving pin into wire net
        addPinCurrent(el.pinAId, -iAtoB);
        addPinCurrent(el.pinBId, iAtoB);
        totalPower += Math.abs((va - vb) * iAtoB);
      } else if (el.kind === 'capacitor') {
        const va = getV(el.nodeA);
        const vb = getV(el.nodeB);
        const iAtoB = (va - vb) * 1e-7;
        addPinCurrent(el.pinAId, -iAtoB);
        addPinCurrent(el.pinBId, iAtoB);
      } else if (el.kind === 'inductor') {
        const r = Math.max(0.05, el.dcResistance ?? 0.5);
        const va = getV(el.nodeA);
        const vb = getV(el.nodeB);
        const iAtoB = (va - vb) / r;
        addPinCurrent(el.pinAId, -iAtoB);
        addPinCurrent(el.pinBId, iAtoB);
        totalPower += Math.abs((va - vb) * iAtoB);
      } else if (el.kind === 'diode') {
        const va = getV(el.anodeNode);
        const vc = getV(el.cathodeNode);
        let iAtoC = 0;
        if (diodeOn.get(el.id)) {
          iAtoC = (va - vc - el.forwardVoltage) / Math.max(0.05, el.onResistance);
        } else {
          iAtoC = (va - vc) * 1e-7;
        }
        addPinCurrent(el.anodePinId, -iAtoC);
        addPinCurrent(el.cathodePinId, iAtoC);
        totalPower += Math.max(0, (va - vc) * iAtoC);
      } else if (el.kind === 'voltage_source') {
        const vsIdx = voltageSources.indexOf(el);
        const iPosToNegInternal = solution![numNodes + vsIdx];
        // Current leaving posPin into external circuit = -iPosToNegInternal
        const iOutPos = -iPosToNegInternal;
        addPinCurrent(el.posPinId, iOutPos);
        addPinCurrent(el.negPinId, -iOutPos);
        totalPower += Math.abs(el.voltage * iOutPos);
      } else if (el.kind === 'npn_transistor') {
        const vb = getV(el.baseNode);
        const vc = getV(el.collectorNode);
        const ve = getV(el.emitterNode);
        const vbeOn = el.vbeOn ?? 0.7;
        const ib = npnBaseOn.get(el.id) ? (vb - ve - vbeOn) / 25 : (vb - ve) * 1e-6;
        const rCe = Math.max(1.5, npnCeResistance.get(el.id) ?? 1e7);
        const ic = (vc - ve) / rCe;
        const ie = ib + ic;
        addPinCurrent(el.basePinId, -ib);
        addPinCurrent(el.collectorPinId, -ic);
        addPinCurrent(el.emitterPinId, ie);
        totalPower += Math.abs((vb - ve) * ib) + Math.abs((vc - ve) * ic);
      }
    }

    state.powerWatts = totalPower;
  }

  // Compute current through each wire via KCL tree traversal per electrical net
  const wireMetrics: Record<string, WireRuntimeMetrics> = {};
  const wiresByNet = new Map<string, WireInstance[]>();
  const partById = new Map(parts.map((p) => [p.instanceId, p]));

  const normWireEndpoint = (partInstanceId: string, pinId: string) =>
    normalizeLegacyBreadboardPinId(partById.get(partInstanceId)?.partId ?? '', pinId);

  for (const wire of wires) {
    const netId =
      netInfo.pinKeyToNet[makePinKey(wire.from.partInstanceId, normWireEndpoint(wire.from.partInstanceId, wire.from.pinId))] ??
      '0';
    const list = wiresByNet.get(netId) ?? [];
    list.push(wire);
    wiresByNet.set(netId, list);
  }

  // Group seated links & breadboard bus bridges per net so KCL propagates cleanly across breadboard buses
  const seatedByNet = new Map<string, Array<{ fromKey: string; toKey: string }>>();
  const activeHoleKeys = new Set<string>();
  for (const w of wires) {
    activeHoleKeys.add(makePinKey(w.from.partInstanceId, normWireEndpoint(w.from.partInstanceId, w.from.pinId)));
    activeHoleKeys.add(makePinKey(w.to.partInstanceId, normWireEndpoint(w.to.partInstanceId, w.to.pinId)));
  }
  for (const link of netInfo.seatedLinks ?? []) {
    const fk = makePinKey(link.from.partInstanceId, link.from.pinId);
    const tk = makePinKey(link.to.partInstanceId, link.to.pinId);
    activeHoleKeys.add(tk);
    const netId = netInfo.pinKeyToNet[fk] ?? '0';
    const list = seatedByNet.get(netId) ?? [];
    list.push({ fromKey: fk, toKey: tk });
    seatedByNet.set(netId, list);
  }

  const busBridgesByNet = new Map<string, Array<{ a: string; b: string }>>();
  for (const part of parts) {
    if (!isBreadboardPartId(part.partId)) continue;
    for (const group of getAllBreadboardBusGroups(part)) {
      const activePinsInGroup = group.pinIds
        .map((pid) => makePinKey(part.instanceId, pid))
        .filter((k) => activeHoleKeys.has(k));
      if (activePinsInGroup.length < 2) continue;
      const netId = netInfo.pinKeyToNet[activePinsInGroup[0]] ?? '0';
      const list = busBridgesByNet.get(netId) ?? [];
      for (let i = 1; i < activePinsInGroup.length; i++) {
        list.push({ a: activePinsInGroup[0], b: activePinsInGroup[i] });
      }
      busBridgesByNet.set(netId, list);
    }
  }

  for (const [netId, netWires] of wiresByNet.entries()) {
    const netV = getV(netId);
    const adj = new Map<string, Array<{ neighbor: string; wire: WireInstance | null }>>();
    const addAdj = (a: string, b: string, wireObj: WireInstance | null) => {
      const listA = adj.get(a) ?? [];
      listA.push({ neighbor: b, wire: wireObj });
      adj.set(a, listA);
      const listB = adj.get(b) ?? [];
      listB.push({ neighbor: a, wire: wireObj });
      adj.set(b, listB);
    };

    for (const wire of netWires) {
      const kFrom = makePinKey(
        wire.from.partInstanceId,
        normWireEndpoint(wire.from.partInstanceId, wire.from.pinId)
      );
      const kTo = makePinKey(
        wire.to.partInstanceId,
        normWireEndpoint(wire.to.partInstanceId, wire.to.pinId)
      );
      addAdj(kFrom, kTo, wire);
    }
    for (const link of seatedByNet.get(netId) ?? []) {
      addAdj(link.fromKey, link.toKey, null);
    }
    for (const bridge of busBridgesByNet.get(netId) ?? []) {
      addAdj(bridge.a, bridge.b, null);
    }

    const visited = new Set<string>();
    const getPinInjection = (pinKey: string) => {
      const [partId, pinId] = pinKey.split(':');
      return partStates[partId]?.pinCurrents[pinId] ?? 0;
    };

    const dfs = (node: string, parentWireId: string | null): number => {
      visited.add(node);
      let netSum = getPinInjection(node);
      for (const edge of adj.get(node) ?? []) {
        if (!visited.has(edge.neighbor)) {
          const childFlow = dfs(edge.neighbor, edge.wire?.id ?? null);
          if (edge.wire) {
            const kFrom = makePinKey(
              edge.wire.from.partInstanceId,
              normWireEndpoint(edge.wire.from.partInstanceId, edge.wire.from.pinId)
            );
            const fromIsNeighbor = kFrom === edge.neighbor;
            const signedCurrent = fromIsNeighbor ? childFlow : -childFlow;
            wireMetrics[edge.wire.id] = {
              voltage: netV,
              current: Math.abs(childFlow),
              fromPinToPin: signedCurrent >= 0,
            };
          }
          netSum += childFlow;
        } else if (edge.wire && edge.wire.id !== parentWireId && !wireMetrics[edge.wire.id]) {
          // Parallel redundant loop wire fallback
          wireMetrics[edge.wire.id] = {
            voltage: netV,
            current: 0,
            fromPinToPin: true,
          };
        }
      }
      return netSum;
    };

    for (const node of adj.keys()) {
      if (!visited.has(node)) {
        dfs(node, null);
      }
    }
  }

  return {
    converged,
    singularMatrix: false,
    netInfo,
    nodeVoltages,
    partStates,
    wireMetrics,
  };
}
