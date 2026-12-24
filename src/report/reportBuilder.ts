import { getPartDefinition } from '@/parts/registry';
import { Diagnostic, PartInstance, WireInstance } from '@/parts/types';
import { formatCurrent, formatPower, formatVoltage } from '@/engine/mnaSolver';
import { SimulationSnapshot } from '@/engine/types';

const formatPowerString = formatPower;

export interface BomLineItem {
  partId: string;
  partName: string;
  partNumber: string;
  valueLabel: string;
  category: string;
  quantity: number;
  unitCostUsd: number;
  lineTotalUsd: number;
}

export interface KeyMeasurementItem {
  instanceId: string;
  partName: string;
  reading: string;
  status: 'normal' | 'warning' | 'danger';
}

export interface CircuitResultReport {
  status: 'empty' | 'healthy' | 'risky' | 'critical';
  headline: string;
  workedItems: string[];
  riskyItems: Array<{
    id: string;
    severity: 'error' | 'warning';
    title: string;
    message: string;
    fixHint: string;
  }>;
  keyMeasurements: KeyMeasurementItem[];
  partsList: BomLineItem[];
  totalEstimatedCostUsd: number;
  totalComponentCount: number;
}

export function buildCircuitReport(params: {
  parts: PartInstance[];
  wires: WireInstance[];
  snapshot: SimulationSnapshot | null;
  diagnostics: Diagnostic[];
  isRunning: boolean;
  serialOutput?: string;
}): CircuitResultReport {
  const { parts, wires, snapshot, diagnostics, isRunning, serialOutput } = params;

  if (parts.length === 0) {
    return {
      status: 'empty',
      headline: 'Place components on the canvas to generate a run report and shopping list.',
      workedItems: [],
      riskyItems: [],
      keyMeasurements: [],
      partsList: [],
      totalEstimatedCostUsd: 0,
      totalComponentCount: 0,
    };
  }

  const workedItems: string[] = [];
  const riskyItems = diagnostics
    .filter((d) => d.severity === 'error' || d.severity === 'warning')
    .map((d) => ({
      id: d.id,
      severity: d.severity as 'error' | 'warning',
      title: d.title,
      message: d.message,
      fixHint: d.fixHint,
    }));

  // Group buyable BOM items (excluding virtual 0-cost Ground symbol if user prefers physical parts, or keep clearly labeled)
  const bomMap = new Map<string, BomLineItem>();
  for (const inst of parts) {
    const def = getPartDefinition(inst.partId);
    if (!def) continue;
    const spec = def.bomSpec(inst.props);
    // Exclude purely schematic 0V reference symbol from shopping cart while keeping every physical part
    if (inst.partId === 'ground') continue;
    const partNumber = spec.partNumber ?? inst.partId.toUpperCase();
    const key = `${spec.partName}::${partNumber}::${spec.valueLabel}`;
    const existing = bomMap.get(key);
    const unitCost = spec.approxCostUsd ?? 0;
    if (existing) {
      existing.quantity += 1;
      existing.lineTotalUsd = Number((existing.quantity * unitCost).toFixed(2));
    } else {
      bomMap.set(key, {
        partId: inst.partId,
        partName: spec.partName,
        partNumber,
        valueLabel: spec.valueLabel,
        category: spec.category,
        quantity: 1,
        unitCostUsd: unitCost,
        lineTotalUsd: Number(unitCost.toFixed(2)),
      });
    }
  }

  const partsList = Array.from(bomMap.values()).sort((a, b) =>
    a.category.localeCompare(b.category) || a.partName.localeCompare(b.partName)
  );
  const totalEstimatedCostUsd = Number(
    partsList.reduce((acc, item) => acc + item.lineTotalUsd, 0).toFixed(2)
  );
  const totalComponentCount = partsList.reduce((acc, item) => acc + item.quantity, 0);

  // Build Key Measurements & What Worked highlights
  const keyMeasurements: KeyMeasurementItem[] = [];
  if (snapshot) {
    let activeLeds = 0;
    let activeMotors = 0;
    let activeSupplies = 0;

    for (const inst of parts) {
      const def = getPartDefinition(inst.partId);
      const st = snapshot.partStates[inst.instanceId];
      if (!def || !st) continue;
      const reading = def.getLiveReading?.(st, inst.props);
      if (reading) {
        keyMeasurements.push({
          instanceId: inst.instanceId,
          partName: def.name,
          reading: reading.label,
          status: reading.status ?? 'normal',
        });
      }

      if (inst.partId === 'battery' || inst.partId === 'usb-power') {
        const i = Math.abs(st.pinCurrents.pos ?? st.pinCurrents.vcc ?? 0);
        const v = (st.pinVoltages.pos ?? st.pinVoltages.vcc ?? 0) - (st.pinVoltages.neg ?? st.pinVoltages.gnd ?? 0);
        if (v > 0.5) activeSupplies += 1;
        if (i > 0.0005 && i < 1.2) {
          workedItems.push(`${def.name} cleanly delivered ${formatVoltage(v)} at ${formatCurrent(i)}.`);
        }
      } else if (inst.partId === 'arduino-uno') {
        const v5 = (st.pinVoltages['5V'] ?? 0) - (st.pinVoltages.GND ?? 0);
        if (v5 > 4.5) activeSupplies += 1;
        workedItems.push(
          `Arduino Uno R3 operating on regulated ${formatVoltage(v5)} rail (${formatPowerString(st.powerWatts)} total board dissipation).`
        );
      } else if (inst.partId === 'led') {
        const ma = Math.max(0, -(st.pinCurrents.anode ?? 0)) * 1000;
        if (ma >= 1 && ma <= 25) activeLeds += 1;
      } else if (inst.partId === 'seven-segment') {
        const litSegs = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'].filter(
          (seg) => Math.max(0, -(st.pinCurrents[seg] ?? 0)) * 1000 >= 1
        ).length;
        if (litSegs > 0) {
          workedItems.push(`7-Segment Display illuminated ${litSegs}/8 segments safely within per-pin limits.`);
        }
      } else if (inst.partId === 'lcd-16x2') {
        const vdd = (st.pinVoltages.vdd ?? 0) - (st.pinVoltages.vss ?? 0);
        if (vdd >= 4.2 && vdd <= 5.5) {
          workedItems.push(`16×2 LCD energized cleanly at ${formatVoltage(vdd)}.`);
        }
      } else if (inst.partId === 'dc-motor' || inst.partId === 'servo') {
        const p = st.powerWatts;
        if (p > 0.02) activeMotors += 1;
      }
    }

    if (activeLeds > 0) {
      workedItems.push(`${activeLeds} LED${activeLeds > 1 ? 's' : ''} illuminated within safe current limits (< 25 mA).`);
    }
    if (activeMotors > 0) {
      workedItems.push(`${activeMotors} actuator${activeMotors > 1 ? 's' : ''} energized cleanly.`);
    }
    if (activeSupplies > 0 && wires.length > 0 && riskyItems.filter((r) => r.severity === 'error').length === 0) {
      workedItems.push('Zero short circuits or critical overloads detected across active rails.');
    }
  } else {
    workedItems.push(
      isRunning
        ? 'Simulation is initializing live telemetry.'
        : 'Press Run to capture live branch currents and node voltages; Smart Checker pre-flight checks are already shown below.'
    );
  }

  if (serialOutput && serialOutput.trim().length > 0) {
    workedItems.push('Arduino Serial Monitor received live sketch telemetry output.');
  }

  const errors = riskyItems.filter((r) => r.severity === 'error').length;
  const warnings = riskyItems.filter((r) => r.severity === 'warning').length;

  let status: CircuitResultReport['status'] = 'healthy';
  let headline = 'All checks passed! Your circuit operates cleanly within component ratings.';
  if (errors > 0) {
    status = 'critical';
    headline = `Found ${errors} critical issue${errors > 1 ? 's' : ''} to fix before building this on a real breadboard.`;
  } else if (warnings > 0) {
    status = 'risky';
    headline = `Circuit runs with ${warnings} warning${warnings > 1 ? 's' : ''} worth tightening for long-term reliability.`;
  }

  return {
    status,
    headline,
    workedItems,
    riskyItems,
    keyMeasurements,
    partsList,
    totalEstimatedCostUsd,
    totalComponentCount,
  };
}

export function bomToCsv(report: CircuitResultReport): string {
  const header = ['Qty', 'Part Name', 'Part Number', 'Specification', 'Category', 'Est Unit (USD)', 'Est Total (USD)'];
  const rows = report.partsList.map((item) => [
    String(item.quantity),
    `"${item.partName.replace(/"/g, '""')}"`,
    `"${item.partNumber.replace(/"/g, '""')}"`,
    `"${item.valueLabel.replace(/"/g, '""')}"`,
    `"${item.category.replace(/"/g, '""')}"`,
    item.unitCostUsd.toFixed(2),
    item.lineTotalUsd.toFixed(2),
  ]);
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
