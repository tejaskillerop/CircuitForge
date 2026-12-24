import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export const lm7805Part: PartDefinition = {
  id: 'lm7805',
  name: 'LM7805 5V Regulator',
  category: 'ic',
  description: 'Linear 5.0V positive voltage regulator in TO-220 package (1A max, requires >= 7V input).',
  pinoutNote:
    'TI / ST L7805CV TO-220 front view (left-to-right): 1 = IN (7V–35V DC), 2 = GND (also metal tab), 3 = OUT (+5.0V). Dropout voltage ≈ 2.0V.',
  tags: ['lm7805', '7805', 'regulator', '5v', 'linear', 'to-220', 'power'],
  width: 90,
  height: 85,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'in', name: 'Pin 1: IN (7V–35V)', shortLabel: 'IN', x: 25, y: 85, side: 'bottom', electricalType: 'power', maxVoltage: 35 },
    { id: 'gnd', name: 'Pin 2: GND (0V)', shortLabel: 'GND', x: 45, y: 85, side: 'bottom', electricalType: 'ground' },
    { id: 'out', name: 'Pin 3: OUT (+5.0V)', shortLabel: 'OUT', x: 65, y: 85, side: 'bottom', electricalType: 'power', maxCurrentMa: 1000 },
  ],
  bomSpec: () => ({
    partName: 'LM7805 5V Linear Regulator (TO-220)',
    partNumber: 'L7805CV',
    valueLabel: '5.0V / 1.0A (Vin 7–35V)',
    category: 'Drivers & ICs',
    approxCostUsd: 0.45,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const hasPrevPass = runtime.pinVoltages.in !== undefined;
    const vin = (runtime.pinVoltages.in ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `7805_q_${instance.instanceId}`, nodeA: pinNetMap.in, nodeB: pinNetMap.gnd, resistance: 1000, pinAId: 'in', pinBId: 'gnd' },
    ];
    if (!hasPrevPass || (vin >= 6.8 && vin <= 36)) {
      elements.push({ kind: 'voltage_source', id: `7805_out_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: 5.0, seriesResistance: 0.1, posPinId: 'out' });
    } else if (vin > 1.5) {
      elements.push({ kind: 'voltage_source', id: `7805_drop_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: Math.max(0, vin - 2.0), seriesResistance: 0.5, posPinId: 'out' });
    } else {
      elements.push({ kind: 'resistor', id: `7805_off_${instance.instanceId}`, nodeA: pinNetMap.out, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'out' });
    }
    return elements;
  },
  getLiveReading: (runtime) => {
    const vin = (runtime.pinVoltages.in ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const vout = (runtime.pinVoltages.out ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const iout = Math.abs(runtime.pinCurrents.out ?? 0);
    return {
      label: `IN ${formatVoltage(vin)} → ${formatVoltage(vout)} (${formatCurrent(iout)})`,
      status: vin > 35 || iout > 1.0 ? 'danger' : vin > 0.5 && vin < 7.0 ? 'warning' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, connectedPins, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const vin = (runtime.pinVoltages.in ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      const iout = Math.abs(runtime.pinCurrents.out ?? 0);
      if (connectedPins.out && vin > 0.5 && vin < 7.0) {
        diagnostics.push({
          id: `7805_drop_${instance.instanceId}`,
          severity: 'warning',
          title: 'LM7805 Input Below 7V Dropout Minimum',
          message: `Pin 1 (IN) sees ${formatVoltage(vin)}; LM7805 needs at least 7.0V (5V + 2V dropout) to regulate cleanly to 5.0V.`,
          fixHint: 'Feed the IN pin from a 9V–12V supply.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'in' }],
          wireIds: [],
        });
      } else if (vin > 35) {
        diagnostics.push({
          id: `7805_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'LM7805 Over-Voltage!',
          message: `Input (${formatVoltage(vin)}) exceeds the 35V maximum rating of LM7805.`,
          fixHint: 'Use a 9V–24V input source.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'in' }],
          wireIds: [],
        });
      }
      const heatW = Math.max(0, vin - 5.0) * iout;
      if (heatW > 2.0) {
        diagnostics.push({
          id: `7805_heat_${instance.instanceId}`,
          severity: 'warning',
          title: 'LM7805 Running Hot — Add Heatsink!',
          message: `Linear drop is dissipating ${heatW.toFixed(2)} W as heat in the TO-220 package.`,
          fixHint: 'Attach a TO-220 heatsink, reduce Vin, or switch to a buck converter.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'out' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: () => (
    <g>
      <line x1="25" y1="62" x2="25" y2="85" stroke="#fb923c" strokeWidth="3" strokeLinecap="round" />
      <line x1="45" y1="62" x2="45" y2="85" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
      <line x1="65" y1="62" x2="65" y2="85" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
      <rect x="20" y="6" width="50" height="24" rx="4" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.1" />
      <circle cx="45" cy="17" r="5" fill="#334155" />
      <rect x="18" y="26" width="54" height="38" rx="5" fill="#18181b" stroke="rgba(255,255,255,0.4)" strokeWidth="1.1" />
      <text x="45" y="45" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">LM7805</text>
      <text x="45" y="56" textAnchor="middle" fill="#fb923c" fontSize="6.5" fontFamily="JetBrains Mono, monospace">5.0V 1A</text>
      <text x="25" y="77" textAnchor="middle" fill="#fb923c" fontSize="6" fontWeight="700">1:IN</text>
      <text x="45" y="77" textAnchor="middle" fill="#2dd4bf" fontSize="6" fontWeight="700">2:GND</text>
      <text x="65" y="77" textAnchor="middle" fill="#38bdf8" fontSize="6" fontWeight="700">3:OUT</text>
    </g>
  ),
};
