import { buildCircuitNetlist, makePinKey } from '@/engine/netlist';
import { SimulationSnapshot } from '@/engine/types';
import { getPartDefinition } from '@/parts/registry';
import { MnaElement, PartInstance, WireInstance } from '@/parts/types';

export interface ProbeEndpoint {
  partInstanceId: string;
  pinId: string;
}

export interface NodeProbeOption {
  endpoint: ProbeEndpoint;
  label: string;
  netId: string;
}

/**
 * Enumerates every probable component pin / terminal in the circuit cleanly.
 */
export function listProbeOptions(
  parts: PartInstance[],
  wires: WireInstance[],
  snapshot?: SimulationSnapshot | null
): NodeProbeOption[] {
  const netInfo = snapshot?.netInfo ?? buildCircuitNetlist(parts, wires);
  const options: NodeProbeOption[] = [];

  for (const part of parts) {
    const def = getPartDefinition(part.partId);
    if (!def) continue;
    // Skip 400/830 individual breadboard tie holes from huge dropdown lists unless needed;
    // breadboard holes can still be probed by clicking directly on the canvas!
    if (part.partId === 'breadboard-half' || part.partId === 'breadboard-full') {
      continue;
    }
    const baseName = part.label || def.name;
    for (const pin of def.pins) {
      const key = makePinKey(part.instanceId, pin.id);
      const netId = netInfo.pinKeyToNet[key] ?? '0';
      options.push({
        endpoint: { partInstanceId: part.instanceId, pinId: pin.id },
        label: `${baseName} · ${pin.shortLabel ?? pin.name}`,
        netId,
      });
    }
  }
  return options;
}

/**
 * Reads DC node voltage (Volts wrt ground 0V) at the probed pin.
 */
export function measureNodeVoltage(
  snapshot: SimulationSnapshot | null,
  target: ProbeEndpoint | null
): number | null {
  if (!snapshot || !target) return null;
  const st = snapshot.partStates[target.partInstanceId];
  if (!st) return null;
  const v = st.pinVoltages[target.pinId];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/**
 * Reads branch current (Amps) passing through the probed pin (falls back to connected wire current).
 */
export function measureNodeCurrent(
  snapshot: SimulationSnapshot | null,
  _parts: PartInstance[],
  wires: WireInstance[],
  target: ProbeEndpoint | null
): number | null {
  if (!snapshot || !target) return null;
  const st = snapshot.partStates[target.partInstanceId];
  const pinI = st?.pinCurrents[target.pinId];
  if (typeof pinI === 'number' && Number.isFinite(pinI) && Math.abs(pinI) > 1e-9) {
    return Math.abs(pinI);
  }
  // Fall back to any wire incident on this endpoint
  for (const w of wires) {
    const match =
      (w.from.partInstanceId === target.partInstanceId && w.from.pinId === target.pinId) ||
      (w.to.partInstanceId === target.partInstanceId && w.to.pinId === target.pinId);
    if (match && snapshot.wireMetrics[w.id]) {
      return Math.abs(snapshot.wireMetrics[w.id].current);
    }
  }
  return typeof pinI === 'number' && Number.isFinite(pinI) ? Math.abs(pinI) : 0;
}

function solveDenseConductance(G: number[][], rhs: number[]): number[] | null {
  const n = rhs.length;
  if (n === 0) return [];
  const M = G.map((row, i) => [...row, rhs[i]]);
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
    if (maxVal < 1e-13) return null;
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
 * Computes equivalent passive resistance (Ohms) between `posProbe` and `comProbe` (defaults to GND `'0'`)
 * using nodal conductance injection (G * V = I_test). Returns `Infinity` when open circuit ("OL").
 */
export function measureEquivalentResistance(
  parts: PartInstance[],
  wires: WireInstance[],
  posProbe: ProbeEndpoint | null,
  comProbe: ProbeEndpoint | null = null
): number | null {
  if (!posProbe) return null;
  const netInfo = buildCircuitNetlist(parts, wires);
  const posNet = netInfo.pinKeyToNet[makePinKey(posProbe.partInstanceId, posProbe.pinId)];
  const comNet = comProbe
    ? netInfo.pinKeyToNet[makePinKey(comProbe.partInstanceId, comProbe.pinId)]
    : '0';

  if (!posNet || !comNet) return null;
  if (posNet === comNet) return 0;

  const passiveEdges: Array<{ a: string; b: string; g: number }> = [];
  const nodeSet = new Set<string>();
  const addNode = (n: string) => {
    if (n && n !== comNet) nodeSet.add(n);
  };

  for (const part of parts) {
    const def = getPartDefinition(part.partId);
    if (!def?.getElectricalElements) continue;
    const pinNetMap: Record<string, string> = {};
    for (const pin of def.pins) {
      pinNetMap[pin.id] = netInfo.pinKeyToNet[makePinKey(part.instanceId, pin.id)] ?? '0';
    }
    const elements: MnaElement[] = def.getElectricalElements({
      instance: part,
      pinNetMap,
      internalNode: (suffix: string) => `int_${part.instanceId}_${suffix}`,
      runtime: { pinVoltages: {}, pinCurrents: {}, powerWatts: 0, simTimeSec: 0 },
      isRunning: false,
    });
    for (const el of elements) {
      if (el.kind === 'resistor') {
        const r = Math.max(1e-4, el.resistance);
        passiveEdges.push({ a: el.nodeA, b: el.nodeB, g: 1 / r });
        addNode(el.nodeA);
        addNode(el.nodeB);
      } else if (el.kind === 'inductor') {
        const r = Math.max(0.05, el.dcResistance ?? 0.5);
        passiveEdges.push({ a: el.nodeA, b: el.nodeB, g: 1 / r });
        addNode(el.nodeA);
        addNode(el.nodeB);
      }
    }
  }

  addNode(posNet);
  const nodeIds = Array.from(nodeSet);
  const idxMap = new Map(nodeIds.map((id, idx) => [id, idx]));
  const n = nodeIds.length;
  const G = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const rhs = new Array<number>(n).fill(0);

  // Small leakage to reference net avoids singular floating subgraphs while reading > 1e8 as OL
  for (let i = 0; i < n; i++) {
    G[i][i] += 1e-11;
  }

  for (const edge of passiveEdges) {
    const ia = edge.a === comNet ? -1 : idxMap.get(edge.a) ?? -1;
    const ib = edge.b === comNet ? -1 : idxMap.get(edge.b) ?? -1;
    if (ia >= 0) G[ia][ia] += edge.g;
    if (ib >= 0) G[ib][ib] += edge.g;
    if (ia >= 0 && ib >= 0) {
      G[ia][ib] -= edge.g;
      G[ib][ia] -= edge.g;
    }
  }

  const posIdx = idxMap.get(posNet);
  if (posIdx === undefined) return Infinity;
  rhs[posIdx] = 1.0;

  const voltages = solveDenseConductance(G, rhs);
  if (!voltages) return Infinity;
  const vPos = voltages[posIdx];
  if (!Number.isFinite(vPos) || vPos > 5e8) return Infinity;
  return Math.max(0, vPos);
}

export function formatOhms(ohms: number | null): string {
  if (ohms === null) return '--';
  if (!Number.isFinite(ohms) || ohms > 1e8) return 'OL (Open)';
  if (ohms >= 1_000_000) return `${(ohms / 1_000_000).toFixed(2)} MΩ`;
  if (ohms >= 1000) return `${(ohms / 1000).toFixed(2)} kΩ`;
  return `${ohms.toFixed(1)} Ω`;
}
