import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export const ams1117Part: PartDefinition = {
  id: 'ams1117',
  name: 'AMS1117-3.3 LDO',
  category: 'ic',
  description: 'Low-dropout 3.3V fixed voltage regulator in SOT-223 package for ESP32 / Pico rails (800 mA max).',
  pinoutNote:
    'AMS1117-3.3 SOT-223 front bottom-pin order (left-to-right): 1 = GND, 2 = VOUT (+3.3V, connected to top tab), 3 = VIN (4.5V–15V). Dropout ≈ 1.1V.',
  tags: ['ams1117', '3.3v', 'ldo', 'regulator', 'sot-223', 'esp32'],
  width: 90,
  height: 75,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'gnd', name: 'Pin 1: GND (0V)', shortLabel: 'GND', x: 25, y: 75, side: 'bottom', electricalType: 'ground' },
    { id: 'out', name: 'Pin 2: VOUT (+3.3V)', shortLabel: 'OUT', x: 45, y: 75, side: 'bottom', electricalType: 'power', maxCurrentMa: 800 },
    { id: 'in', name: 'Pin 3: VIN (4.5V–15V)', shortLabel: 'IN', x: 65, y: 75, side: 'bottom', electricalType: 'power', maxVoltage: 15 },
  ],
  bomSpec: () => ({
    partName: 'AMS1117-3.3V LDO Regulator (SOT-223)',
    partNumber: 'AMS1117-3.3',
    valueLabel: '3.3V / 800mA LDO',
    category: 'Drivers & ICs',
    approxCostUsd: 0.3,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const hasPrevPass = runtime.pinVoltages.in !== undefined;
    const vin = (runtime.pinVoltages.in ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `1117_q_${instance.instanceId}`, nodeA: pinNetMap.in, nodeB: pinNetMap.gnd, resistance: 1200, pinAId: 'in', pinBId: 'gnd' },
    ];
    if (!hasPrevPass || (vin >= 4.4 && vin <= 15.5)) {
      elements.push({ kind: 'voltage_source', id: `1117_out_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: 3.3, seriesResistance: 0.1, posPinId: 'out' });
    } else if (vin > 1.2) {
      elements.push({ kind: 'voltage_source', id: `1117_drop_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: Math.max(0, vin - 1.15), seriesResistance: 0.5, posPinId: 'out' });
    } else {
      elements.push({ kind: 'resistor', id: `1117_off_${instance.instanceId}`, nodeA: pinNetMap.out, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'out' });
    }
    return elements;
  },
  getLiveReading: (runtime) => {
    const vin = (runtime.pinVoltages.in ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const vout = (runtime.pinVoltages.out ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const iout = Math.abs(runtime.pinCurrents.out ?? 0);
    return {
      label: `IN ${formatVoltage(vin)} → ${formatVoltage(vout)} (${formatCurrent(iout)})`,
      status: vin > 15 || iout > 0.8 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, connectedPins, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const vin = (runtime.pinVoltages.in ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if (vin > 15) {
        diagnostics.push({
          id: `1117_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'AMS1117 Over-Voltage!',
          message: `VIN (${formatVoltage(vin)}) exceeds AMS1117's 15V maximum input rating.`,
          fixHint: 'Step down to 5V or 9V before the AMS1117.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'in' }],
          wireIds: [],
        });
      } else if (connectedPins.out && vin > 0.5 && vin < 4.4) {
        diagnostics.push({
          id: `1117_drop_${instance.instanceId}`,
          severity: 'warning',
          title: 'AMS1117 Below 4.4V Dropout Threshold',
          message: `VIN sees ${formatVoltage(vin)}; AMS1117 needs >= 4.4V for clean 3.3V regulation.`,
          fixHint: 'Supply VIN from USB 5V or higher.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'in' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: () => (
    <g>
      <line x1="25" y1="54" x2="25" y2="75" stroke="#94a3b8" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="45" y1="54" x2="45" y2="75" stroke="#38bdf8" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="65" y1="54" x2="65" y2="75" stroke="#fb923c" strokeWidth="2.8" strokeLinecap="round" />
      <rect x="33" y="8" width="24" height="14" rx="2" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
      <rect x="16" y="20" width="58" height="34" rx="5" fill="#18181b" stroke="rgba(255,255,255,0.45)" strokeWidth="1.1" />
      <text x="45" y="38" textAnchor="middle" fill="#f8fafc" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">AMS1117</text>
      <text x="45" y="48" textAnchor="middle" fill="#38bdf8" fontSize="6.5" fontFamily="JetBrains Mono, monospace">3.3V LDO</text>
      <text x="25" y="67" textAnchor="middle" fill="#2dd4bf" fontSize="5.6" fontWeight="700">1:GND</text>
      <text x="45" y="67" textAnchor="middle" fill="#38bdf8" fontSize="5.6" fontWeight="700">2:OUT</text>
      <text x="65" y="67" textAnchor="middle" fill="#fb923c" fontSize="5.6" fontWeight="700">3:IN</text>
    </g>
  ),
};
