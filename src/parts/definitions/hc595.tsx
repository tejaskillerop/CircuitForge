import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface Hc595Props extends Record<string, unknown> {
  outputByte: number;
}

export const hc595Part: PartDefinition<Hc595Props> = {
  id: 'hc595',
  name: '74HC595 Shift Register',
  category: 'ic',
  description: '8-bit serial-in, parallel-out shift register in DIP-16 for expanding microcontroller LED/output pins.',
  pinoutNote:
    'SN74HC595N DIP-16 datasheet pinout (pins 1–8 left, 9–16 right): 1–7 QB–QH, 8 GND, 9 QH\', 10 SRCLR# (active-low clear), 11 SRCLK, 12 RCLK (latch), 13 OE# (active-low enable), 14 SER, 15 QA, 16 VCC (2V–6V). Set Output Byte (0–255) in Inspector to inspect shifted QA–QH bit outputs in steady DC.',
  tags: ['74hc595', 'shift register', 'io expander', 'dip-16', 'digital', 'ic'],
  model3d: { kind: 'dip-ic' },
  width: 140,
  height: 180,
  defaultProps: { outputByte: 170 },
  propertySchema: [
    { key: 'outputByte', label: 'Latched Shift Byte (0–255)', type: 'number', min: 0, max: 255, step: 1 },
  ],
  pins: [
    { id: 'qb', name: 'Pin 1: QB', shortLabel: 'QB', x: 0, y: 20, side: 'left', electricalType: 'output', optional: true, maxCurrentMa: 35 },
    { id: 'qc', name: 'Pin 2: QC', shortLabel: 'QC', x: 0, y: 40, side: 'left', electricalType: 'output', optional: true, maxCurrentMa: 35 },
    { id: 'qd', name: 'Pin 3: QD', shortLabel: 'QD', x: 0, y: 60, side: 'left', electricalType: 'output', optional: true, maxCurrentMa: 35 },
    { id: 'qe', name: 'Pin 4: QE', shortLabel: 'QE', x: 0, y: 80, side: 'left', electricalType: 'output', optional: true, maxCurrentMa: 35 },
    { id: 'qf', name: 'Pin 5: QF', shortLabel: 'QF', x: 0, y: 100, side: 'left', electricalType: 'output', optional: true, maxCurrentMa: 35 },
    { id: 'qg', name: 'Pin 6: QG', shortLabel: 'QG', x: 0, y: 120, side: 'left', electricalType: 'output', optional: true, maxCurrentMa: 35 },
    { id: 'qh', name: 'Pin 7: QH', shortLabel: 'QH', x: 0, y: 140, side: 'left', electricalType: 'output', optional: true, maxCurrentMa: 35 },
    { id: 'gnd', name: 'Pin 8: GND', shortLabel: 'GND', x: 0, y: 160, side: 'left', electricalType: 'ground' },

    { id: 'qhp', name: 'Pin 9: QH\' (Serial Cascade Out)', shortLabel: "QH'", x: 140, y: 160, side: 'right', electricalType: 'output', optional: true },
    { id: 'srclr', name: 'Pin 10: SRCLR# (Active-LOW Clear)', shortLabel: 'CLR', x: 140, y: 140, side: 'right', electricalType: 'digital', optional: true },
    { id: 'srclk', name: 'Pin 11: SRCLK (Shift Clock)', shortLabel: 'SCK', x: 140, y: 120, side: 'right', electricalType: 'digital', optional: true },
    { id: 'rclk', name: 'Pin 12: RCLK (Storage Latch)', shortLabel: 'RCK', x: 140, y: 100, side: 'right', electricalType: 'digital', optional: true },
    { id: 'oe', name: 'Pin 13: OE# (Active-LOW Enable)', shortLabel: 'OE#', x: 140, y: 80, side: 'right', electricalType: 'digital', optional: true },
    { id: 'ser', name: 'Pin 14: SER (Serial Data In)', shortLabel: 'SER', x: 140, y: 60, side: 'right', electricalType: 'digital', optional: true },
    { id: 'qa', name: 'Pin 15: QA', shortLabel: 'QA', x: 140, y: 40, side: 'right', electricalType: 'output', optional: true, maxCurrentMa: 35 },
    { id: 'vcc', name: 'Pin 16: VCC (2V–6V)', shortLabel: 'VCC', x: 140, y: 20, side: 'right', electricalType: 'power', maxVoltage: 6 },
  ],
  bomSpec: () => ({
    partName: '74HC595 8-Bit Shift Register (DIP-16)',
    partNumber: 'SN74HC595N',
    valueLabel: '8-Bit SIPO • 2–6V',
    category: 'Drivers & ICs',
    approxCostUsd: 0.45,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `595_sup_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 2500, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    for (const inp of ['srclr', 'srclk', 'rclk', 'oe', 'ser']) {
      elements.push({ kind: 'resistor', id: `595_${inp}_${instance.instanceId}`, nodeA: pinNetMap[inp], nodeB: pinNetMap.gnd, resistance: 1_000_000, pinAId: inp });
    }
    const byte = Math.max(0, Math.min(255, Math.round(Number(instance.props.outputByte ?? 170))));
    const qPins = ['qa', 'qb', 'qc', 'qd', 'qe', 'qf', 'qg', 'qh'];
    qPins.forEach((pinId, bit) => {
      if (vcc >= 2.0) {
        const high = Boolean((byte >> bit) & 1);
        elements.push({ kind: 'voltage_source', id: `595_${pinId}_${instance.instanceId}`, posNode: pinNetMap[pinId], negNode: pinNetMap.gnd, voltage: high ? vcc : 0, seriesResistance: 25, posPinId: pinId });
      }
    });
    return elements;
  },
  getLiveReading: (runtime, props) => ({
    label: `0x${Math.round(Number(props.outputByte ?? 170)).toString(16).toUpperCase().padStart(2, '0')} (${formatVoltage(runtime.pinVoltages.vcc ?? 0)})`,
    status: (runtime.pinVoltages.vcc ?? 0) > 6 ? 'danger' : 'normal',
  }),
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if (vcc > 6.2) {
        diagnostics.push({
          id: `595_ov_${instance.instanceId}`,
          severity: 'error',
          title: '74HC595 Over-Voltage!',
          message: `VCC (${formatVoltage(vcc)}) exceeds the 6.0V max rating of HC CMOS logic.`,
          fixHint: 'Power the 74HC595 from 5V or 3.3V.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: () => {
    const left = ['1 QB', '2 QC', '3 QD', '4 QE', '5 QF', '6 QG', '7 QH', '8 GND'];
    const right = ['VCC 16', 'QA 15', 'SER 14', 'OE# 13', 'RCK 12', 'SCK 11', 'CLR 10', "QH' 9"];
    return (
      <g>
        {[20, 40, 60, 80, 100, 120, 140, 160].map((y, i) => (
          <g key={y}>
            <rect x="0" y={y - 3} width="16" height="6" rx="2" fill="#cbd5e1" />
            <rect x="124" y={y - 3} width="16" height="6" rx="2" fill="#cbd5e1" />
            <text x="20" y={y + 2.5} fill={i === 7 ? '#2dd4bf' : '#cbd5e1'} fontSize="6" fontFamily="JetBrains Mono, monospace">{left[i]}</text>
            <text x="120" y={y + 2.5} textAnchor="end" fill={i === 0 ? '#fb923c' : '#cbd5e1'} fontSize="6" fontFamily="JetBrains Mono, monospace">{right[i]}</text>
          </g>
        ))}
        <rect x="15" y="6" width="110" height="168" rx="10" fill="#18181b" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
        <path d="M 60 6 A 10 10 0 0 0 80 6" fill="#09090b" stroke="rgba(255,255,255,0.28)" />
        <text x="70" y="90" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">74HC595</text>
        <text x="70" y="102" textAnchor="middle" fill="#64748b" fontSize="6.5" fontFamily="JetBrains Mono, monospace">DIP-16</text>
      </g>
    );
  },
};
