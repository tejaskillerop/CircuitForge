import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export const lm324Part: PartDefinition = {
  id: 'lm324',
  name: 'LM324 Quad Op-Amp',
  category: 'ic',
  description: 'Single-supply quad operational amplifier in DIP-14 package (four independent op-amps).',
  pinoutNote:
    'TI LM324N DIP-14 datasheet pinout (pins 1–7 left top-to-bottom, 8–14 right bottom-to-top): 1 OUT1, 2 IN1-, 3 IN1+, 4 VCC, 5 IN2+, 6 IN2-, 7 OUT2 | 8 OUT3, 9 IN3-, 10 IN3+, 11 GND, 12 IN4+, 13 IN4-, 14 OUT4.',
  tags: ['lm324', 'quad', 'op-amp', 'dip-14', 'amplifier', 'ic'],
  width: 130,
  height: 160,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'out1', name: 'Pin 1: OUT1', shortLabel: 'OUT1', x: 0, y: 20, side: 'left', electricalType: 'output', maxCurrentMa: 40 },
    { id: 'in1m', name: 'Pin 2: IN1-', shortLabel: '1-', x: 0, y: 40, side: 'left', electricalType: 'analog' },
    { id: 'in1p', name: 'Pin 3: IN1+', shortLabel: '1+', x: 0, y: 60, side: 'left', electricalType: 'analog' },
    { id: 'vcc', name: 'Pin 4: VCC+ (3V–32V)', shortLabel: 'VCC', x: 0, y: 80, side: 'left', electricalType: 'power', maxVoltage: 32 },
    { id: 'in2p', name: 'Pin 5: IN2+', shortLabel: '2+', x: 0, y: 100, side: 'left', electricalType: 'analog', optional: true },
    { id: 'in2m', name: 'Pin 6: IN2-', shortLabel: '2-', x: 0, y: 120, side: 'left', electricalType: 'analog', optional: true },
    { id: 'out2', name: 'Pin 7: OUT2', shortLabel: 'OUT2', x: 0, y: 140, side: 'left', electricalType: 'output', optional: true },

    { id: 'out3', name: 'Pin 8: OUT3', shortLabel: 'OUT3', x: 130, y: 140, side: 'right', electricalType: 'output', optional: true },
    { id: 'in3m', name: 'Pin 9: IN3-', shortLabel: '3-', x: 130, y: 120, side: 'right', electricalType: 'analog', optional: true },
    { id: 'in3p', name: 'Pin 10: IN3+', shortLabel: '3+', x: 130, y: 100, side: 'right', electricalType: 'analog', optional: true },
    { id: 'gnd', name: 'Pin 11: GND / VEE', shortLabel: 'GND', x: 130, y: 80, side: 'right', electricalType: 'ground' },
    { id: 'in4p', name: 'Pin 12: IN4+', shortLabel: '4+', x: 130, y: 60, side: 'right', electricalType: 'analog', optional: true },
    { id: 'in4m', name: 'Pin 13: IN4-', shortLabel: '4-', x: 130, y: 40, side: 'right', electricalType: 'analog', optional: true },
    { id: 'out4', name: 'Pin 14: OUT4', shortLabel: 'OUT4', x: 130, y: 20, side: 'right', electricalType: 'output', optional: true },
  ],
  bomSpec: () => ({
    partName: 'LM324 Quad Op-Amp (DIP-14)',
    partNumber: 'LM324N',
    valueLabel: 'Quad Op-Amp 3–32V',
    category: 'Drivers & ICs',
    approxCostUsd: 0.45,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `324_sup_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 3000, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    for (const ch of [1, 2, 3, 4]) {
      elements.push(
        { kind: 'resistor', id: `324_${ch}m_${instance.instanceId}`, nodeA: pinNetMap[`in${ch}m`], nodeB: pinNetMap.gnd, resistance: 1_000_000, pinAId: `in${ch}m` },
        { kind: 'resistor', id: `324_${ch}p_${instance.instanceId}`, nodeA: pinNetMap[`in${ch}p`], nodeB: pinNetMap.gnd, resistance: 1_000_000, pinAId: `in${ch}p` }
      );
      if (vcc >= 3.0) {
        const diff = (runtime.pinVoltages[`in${ch}p`] ?? 0) - (runtime.pinVoltages[`in${ch}m`] ?? 0);
        const vout = Math.max(0.05, Math.min(vcc - 1.5, vcc * 0.5 + diff * 50));
        elements.push({ kind: 'voltage_source', id: `324_o${ch}_${instance.instanceId}`, posNode: pinNetMap[`out${ch}`], negNode: pinNetMap.gnd, voltage: vout, seriesResistance: 50, posPinId: `out${ch}` });
      }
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
      if ((connectedPins.out1 || connectedPins.out2 || connectedPins.out3 || connectedPins.out4) && (!connectedPins.vcc || !connectedPins.gnd)) {
        diagnostics.push({
          id: `lm324_pwr_${instance.instanceId}`,
          severity: 'error',
          title: 'LM324 Power Rails Missing',
          message: 'Pin 4 (VCC) and Pin 11 (GND) must both be wired to operate the LM324 quad op-amp.',
          fixHint: 'Connect Pin 4 to 5V–12V and Pin 11 to ground.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [
            { partInstanceId: instance.instanceId, pinId: 'vcc' },
            { partInstanceId: instance.instanceId, pinId: 'gnd' },
          ],
          wireIds: [],
        });
      } else if (vcc > 32) {
        diagnostics.push({
          id: `lm324_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'LM324 Over-Voltage!',
          message: `VCC (${formatVoltage(vcc)}) exceeds the 32V rating.`,
          fixHint: 'Keep supply voltage at or below 32V.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: () => {
    const left = ['1 OUT1', '2 IN1-', '3 IN1+', '4 VCC', '5 IN2+', '6 IN2-', '7 OUT2'];
    const right = ['OUT4 14', 'IN4- 13', 'IN4+ 12', 'GND 11', 'IN3+ 10', 'IN3- 9', 'OUT3 8'];
    return (
      <g>
        {[20, 40, 60, 80, 100, 120, 140].map((y, i) => (
          <g key={y}>
            <rect x="0" y={y - 3} width="14" height="6" rx="2" fill="#cbd5e1" />
            <rect x="116" y={y - 3} width="14" height="6" rx="2" fill="#cbd5e1" />
            <text x="19" y={y + 2.5} fill={i === 3 ? '#fb923c' : '#cbd5e1'} fontSize="5.8" fontFamily="JetBrains Mono, monospace">{left[i]}</text>
            <text x="111" y={y + 2.5} textAnchor="end" fill={i === 3 ? '#2dd4bf' : '#cbd5e1'} fontSize="5.8" fontFamily="JetBrains Mono, monospace">{right[i]}</text>
          </g>
        ))}
        <rect x="14" y="6" width="102" height="148" rx="10" fill="#18181b" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
        <path d="M 57 6 A 8 8 0 0 0 73 6" fill="#09090b" stroke="rgba(255,255,255,0.28)" />
        <text x="65" y="83" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">LM324</text>
      </g>
    );
  },
};
