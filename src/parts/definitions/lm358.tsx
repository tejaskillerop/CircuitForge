import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export const lm358Part: PartDefinition = {
  id: 'lm358',
  name: 'LM358 Dual Op-Amp',
  category: 'ic',
  description: 'Single-supply dual operational amplifier in DIP-8 package (gain/buffer/comparator stage).',
  pinoutNote:
    'TI LM358P DIP-8 datasheet pinout (pins 1–4 left top-to-bottom, 5–8 right bottom-to-top): 1 OUT1, 2 IN1-, 3 IN1+, 4 GND, 5 IN2+, 6 IN2-, 7 OUT2, 8 VCC (3V–32V). Max output ≈ VCC - 1.5V.',
  tags: ['lm358', 'op-amp', 'amplifier', 'analog', 'dip-8', 'ic'],
  model3d: { kind: 'dip-ic' },
  width: 120,
  height: 100,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'out1', name: 'Pin 1: OUT1', shortLabel: 'OUT1', x: 0, y: 20, side: 'left', electricalType: 'output', maxCurrentMa: 40 },
    { id: 'in1m', name: 'Pin 2: IN1- (Inverting)', shortLabel: '1-', x: 0, y: 40, side: 'left', electricalType: 'analog' },
    { id: 'in1p', name: 'Pin 3: IN1+ (Non-Inv)', shortLabel: '1+', x: 0, y: 60, side: 'left', electricalType: 'analog' },
    { id: 'gnd', name: 'Pin 4: GND / VEE', shortLabel: 'GND', x: 0, y: 80, side: 'left', electricalType: 'ground' },
    { id: 'in2p', name: 'Pin 5: IN2+ (Non-Inv)', shortLabel: '2+', x: 120, y: 80, side: 'right', electricalType: 'analog', optional: true },
    { id: 'in2m', name: 'Pin 6: IN2- (Inverting)', shortLabel: '2-', x: 120, y: 60, side: 'right', electricalType: 'analog', optional: true },
    { id: 'out2', name: 'Pin 7: OUT2', shortLabel: 'OUT2', x: 120, y: 40, side: 'right', electricalType: 'output', optional: true, maxCurrentMa: 40 },
    { id: 'vcc', name: 'Pin 8: VCC+ (3V–32V)', shortLabel: 'VCC', x: 120, y: 20, side: 'right', electricalType: 'power', maxVoltage: 32 },
  ],
  bomSpec: () => ({
    partName: 'LM358 Dual Op-Amp (DIP-8)',
    partNumber: 'LM358P',
    valueLabel: 'Dual Op-Amp 3–32V',
    category: 'Drivers & ICs',
    approxCostUsd: 0.35,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const gnd = runtime.pinVoltages.gnd ?? 0;
    const vcc = (runtime.pinVoltages.vcc ?? 0) - gnd;
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `358_sup_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 5000, pinAId: 'vcc', pinBId: 'gnd' },
      { kind: 'resistor', id: `358_1m_${instance.instanceId}`, nodeA: pinNetMap.in1m, nodeB: pinNetMap.gnd, resistance: 1_000_000, pinAId: 'in1m' },
      { kind: 'resistor', id: `358_1p_${instance.instanceId}`, nodeA: pinNetMap.in1p, nodeB: pinNetMap.gnd, resistance: 1_000_000, pinAId: 'in1p' },
      { kind: 'resistor', id: `358_2m_${instance.instanceId}`, nodeA: pinNetMap.in2m, nodeB: pinNetMap.gnd, resistance: 1_000_000, pinAId: 'in2m' },
      { kind: 'resistor', id: `358_2p_${instance.instanceId}`, nodeA: pinNetMap.in2p, nodeB: pinNetMap.gnd, resistance: 1_000_000, pinAId: 'in2p' },
    ];
    if (vcc >= 3.0) {
      const diff1 = (runtime.pinVoltages.in1p ?? 0) - (runtime.pinVoltages.in1m ?? 0);
      const vout1 = Math.max(0.05, Math.min(vcc - 1.5, vcc * 0.5 + diff1 * 50));
      const diff2 = (runtime.pinVoltages.in2p ?? 0) - (runtime.pinVoltages.in2m ?? 0);
      const vout2 = Math.max(0.05, Math.min(vcc - 1.5, vcc * 0.5 + diff2 * 50));
      elements.push(
        { kind: 'voltage_source', id: `358_o1_${instance.instanceId}`, posNode: pinNetMap.out1, negNode: pinNetMap.gnd, voltage: vout1, seriesResistance: 50, posPinId: 'out1' },
        { kind: 'voltage_source', id: `358_o2_${instance.instanceId}`, posNode: pinNetMap.out2, negNode: pinNetMap.gnd, voltage: vout2, seriesResistance: 50, posPinId: 'out2' }
      );
    }
    return elements;
  },
  getLiveReading: (runtime) => ({
    label: `OUT1 ${formatVoltage(runtime.pinVoltages.out1 ?? 0)}`,
    status: (runtime.pinVoltages.vcc ?? 0) > 32 ? 'danger' : 'normal',
  }),
  checkerRules: [
    ({ instance, connectedPins, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if ((connectedPins.out1 || connectedPins.out2) && (!connectedPins.vcc || !connectedPins.gnd)) {
        diagnostics.push({
          id: `lm358_pwr_${instance.instanceId}`,
          severity: 'error',
          title: 'LM358 Op-Amp Missing Supply Rails',
          message: 'Connect Pin 8 (VCC) and Pin 4 (GND) to power the LM358 outputs.',
          fixHint: 'Wire Pin 8 to 5V–12V and Pin 4 to GND.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
          wireIds: [],
        });
      }
      if (vcc > 32) {
        diagnostics.push({
          id: `lm358_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'LM358 Over-Voltage!',
          message: `Supply (${formatVoltage(vcc)}) exceeds the 32V LM358 limit.`,
          fixHint: 'Use a 5V–24V power rail.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: () => {
    const left = ['1 OUT1', '2 IN1-', '3 IN1+', '4 GND'];
    const right = ['VCC 8', 'OUT2 7', 'IN2- 6', 'IN2+ 5'];
    return (
      <g>
        {[20, 40, 60, 80].map((y) => (
          <g key={y}>
            <rect x="0" y={y - 3.5} width="16" height="7" rx="1.5" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.5" />
            <rect x="104" y={y - 3.5} width="16" height="7" rx="1.5" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.5" />
          </g>
        ))}
        <rect x="13" y="6" width="94" height="88" rx="4" fill="#181b20" stroke="#0b0e14" strokeWidth="2.4" />
        <rect x="16" y="9" width="88" height="82" rx="2" fill="#232832" stroke="#334155" strokeWidth="1" />
        <path d="M 52 6 A 8 8 0 0 0 68 6" fill="#090d16" stroke="#0b0e14" strokeWidth="1.5" />
        <circle cx="22" cy="14" r="2.5" fill="#ff7a3d" stroke="#0b0e14" strokeWidth="1" />
        <text x="60" y="48" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="800" fontFamily="JetBrains Mono, monospace">LM358P</text>
        <text x="60" y="59" textAnchor="middle" fill="#94a3b8" fontSize="5.8" fontFamily="JetBrains Mono, monospace">DUAL OP-AMP</text>
        {[20, 40, 60, 80].map((y, idx) => (
          <g key={`lbl-${y}`}>
            <text x="19" y={y + 2.5} fill={idx === 3 ? '#2dd4bf' : idx === 0 ? '#fb923c' : '#cbd5e1'} fontSize="5.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">{left[idx]}</text>
            <text x="101" y={y + 2.5} textAnchor="end" fill={idx === 0 ? '#fb923c' : '#cbd5e1'} fontSize="5.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">{right[idx]}</text>
          </g>
        ))}
      </g>
    );
  },
};
