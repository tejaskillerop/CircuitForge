import { Diagnostic, WireEndpoint } from '@/parts/types';
import { getCircuitMentorSnapshot, MentorCircuitSnapshot, MentorPartState } from './mentorHook';

export interface AnalyzedPartReading {
  instanceId: string;
  partId: string;
  name: string;
  voltageDropV: number;
  maxCurrentMa: number;
  powerMw: number;
  liveReading: string | null;
}

export interface MentorContextAnalysis {
  snapshot: Readonly<MentorCircuitSnapshot>;
  isEmpty: boolean;
  isHealthy: boolean;
  hasDiagnostics: boolean;
  primaryDiagnostic: Diagnostic | null;
  partReadings: AnalyzedPartReading[];
  summaryText: string;
  llmContextPayload: string;
}

export function computePartSummaryMetrics(part: MentorPartState): AnalyzedPartReading {
  const voltages = part.pins.map((p) => p.voltageV);
  const maxV = voltages.length ? Math.max(...voltages) : 0;
  const minV = voltages.length ? Math.min(...voltages) : 0;
  const voltageDropV = Number((maxV - minV).toFixed(2));
  const maxCurrentMa = Number(
    part.pins.reduce((acc, p) => Math.max(acc, Math.abs(p.currentMa)), 0).toFixed(2)
  );
  return {
    instanceId: part.instanceId,
    partId: part.partId,
    name: part.name,
    voltageDropV,
    maxCurrentMa,
    powerMw: part.powerMw,
    liveReading: part.liveReading,
  };
}

/**
 * Reads the read-only MentorCircuitSnapshot (or a provided snapshot for pure testing)
 * and extracts verified measurements, diagnostics, and grounded LLM prompt context.
 */
function diagnosticPriority(d: Diagnostic): number {
  if (d.id.startsWith('bat_short_') || d.id.startsWith('global_singular_loop')) return 0;
  if (d.id.startsWith('global_mcu_inductive_') || d.id.startsWith('uno_pin_oc_')) return 1;
  if (d.id.startsWith('led_no_res_') || d.id.startsWith('led_high_ma_')) return 2;
  if (d.severity === 'error') return 3;
  if (d.severity === 'warning') return 4;
  return 5;
}

export function analyzeMentorContext(
  explicitSnapshot?: Readonly<MentorCircuitSnapshot>
): MentorContextAnalysis {
  const snapshot = explicitSnapshot ?? getCircuitMentorSnapshot();
  const isEmpty = snapshot.parts.length === 0;
  const hasDiagnostics = snapshot.checker.diagnostics.length > 0;
  const primaryDiagnostic =
    [...snapshot.checker.diagnostics].sort(
      (a, b) => diagnosticPriority(a) - diagnosticPriority(b)
    )[0] ?? null;
  const isHealthy = !isEmpty && snapshot.checker.errorCount === 0 && snapshot.checker.warningCount === 0;

  const partReadings = snapshot.parts.map(computePartSummaryMetrics);

  const lines: string[] = [
    `Project: "${snapshot.projectName}" | Simulation: ${snapshot.isRunning ? 'RUNNING' : 'STANDBY (not running)'}`,
    `Parts (${snapshot.parts.length}):`,
  ];

  for (const p of snapshot.parts) {
    const m = partReadings.find((r) => r.instanceId === p.instanceId)!;
    const propsText = Object.entries(p.props)
      .map(([k, v]) => `${k}=${String(v)}`)
      .join(', ');
    const pinText = p.pins
      .map((pin) => `${pin.id}:${pin.voltageV}V/${pin.currentMa}mA`)
      .join(' | ');
    lines.push(
      `- ${p.name} [${p.instanceId}] (${propsText || 'default'}): ΔV=${m.voltageDropV}V, I=${m.maxCurrentMa}mA, P=${m.powerMw}mW | Pins: ${pinText}`
    );
  }

  lines.push(`Wires (${snapshot.wires.length}):`);
  for (const w of snapshot.wires) {
    lines.push(
      `- ${w.from.partInstanceId}.${w.from.pinId} -> ${w.to.partInstanceId}.${w.to.pinId} (${w.voltageV}V, ${w.currentMa}mA)`
    );
  }

  if (snapshot.checker.diagnostics.length > 0) {
    lines.push(`Checker Diagnostics (${snapshot.checker.diagnostics.length}):`);
    for (const d of snapshot.checker.diagnostics) {
      lines.push(`- [${d.severity.toUpperCase()}] ${d.title}: ${d.message} Fix: ${d.fixHint}`);
    }
  } else if (!isEmpty) {
    lines.push('Checker Diagnostics: None (0 errors, 0 warnings).');
  }

  if (snapshot.arduino.hasUno) {
    lines.push(`Arduino Compiled: ${snapshot.arduino.compiledOk ? 'OK' : `ERROR (${snapshot.arduino.compileMessage ?? 'unknown'})`}`);
    if (snapshot.arduino.serialLines.length > 0) {
      lines.push(`Recent Serial Output:\n${snapshot.arduino.serialLines.slice(-8).join('\n')}`);
    }
    lines.push(`Arduino Sketch:\n${snapshot.arduino.code.slice(0, 1200)}`);
  }

  const llmContextPayload = JSON.stringify(
    {
      projectName: snapshot.projectName,
      isRunning: snapshot.isRunning,
      parts: snapshot.parts.map((p) => ({
        instanceId: p.instanceId,
        partId: p.partId,
        name: p.name,
        props: p.props,
        powerMw: p.powerMw,
        liveReading: p.liveReading,
        pins: p.pins,
      })),
      wires: snapshot.wires,
      checker: snapshot.checker,
      arduino: snapshot.arduino.hasUno
        ? {
            compiledOk: snapshot.arduino.compiledOk,
            compileMessage: snapshot.arduino.compileMessage,
            baudRate: snapshot.arduino.baudRate,
            serialLines: snapshot.arduino.serialLines.slice(-10),
            code: snapshot.arduino.code,
          }
        : null,
    },
    null,
    2
  );

  return {
    snapshot,
    isEmpty,
    isHealthy,
    hasDiagnostics,
    primaryDiagnostic,
    partReadings,
    summaryText: lines.join('\n'),
    llmContextPayload,
  };
}

export function findPartHighlight(
  snapshot: Readonly<MentorCircuitSnapshot>,
  query: string
): { partInstanceIds: string[]; pinRefs: WireEndpoint[] } | null {
  const q = query.toLowerCase();
  const matched = snapshot.parts.filter(
    (p) => q.includes(p.partId.replace('-', ' ')) || q.includes(p.name.toLowerCase()) || q.includes(p.instanceId.toLowerCase())
  );
  if (matched.length === 0) return null;
  return {
    partInstanceIds: matched.map((p) => p.instanceId),
    pinRefs: matched.flatMap((p) => p.pins.slice(0, 2).map((pin) => ({ partInstanceId: p.instanceId, pinId: pin.id }))),
  };
}
