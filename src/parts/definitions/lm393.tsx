import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export const lm393Part: PartDefinition = {
  id: 'lm393',
  name: 'LM393 Comparator',
  category: 'ic',
  description: 'Dual differential comparator in DIP-8 with open-collector outputs (requires external pull-up resistor).',
  pinoutNote:
    'TI LM393P DIP-8 datasheet pinout: 1 OUT1, 2 IN1-, 3 IN1+, 4 GND | 5 IN2+, 6 IN2-, 7 OUT2, 8 VCC (2V–36V). Outputs are open-collector — connect a pull-up resistor (e.g. 4.7kΩ–10kΩ) to VCC to see a HIGH level.',
  tags: ['lm393', 'comparator', 'open-collector', 'dip-8', 'analog', 'ic'],
  model3d: { kind: 'dip-ic' },
  width: 120,
  height: 100,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'out1', name: 'Pin 1: OUT1 (Open-Collector)', shortLabel: 'OUT1', x: 0, y: 20, side: 'left', electricalType: 'output' },
    { id: 'in1m', name: 'Pin 2: IN1-', shortLabel: '1-', x: 0, y: 40, side: 'left', electricalType: 'analog' },
    { id: 'in1p', name: 'Pin 3: IN1+', shortLabel: '1+', x: 0, y: 60, side: 'left', electricalType: 'analog' },
    { id: 'gnd', name: 'Pin 4: GND', shortLabel: 'GND', x: 0, y: 80, side: 'left', electricalType: 'ground' },
    { id: 'in2p', name: 'Pin 5: IN2+', shortLabel: '2+', x: 120, y: 80, side: 'right', electricalType: 'analog', optional: true },
    { id: 'in2m', name: 'Pin 6: IN2-', shortLabel: '2-', x: 120, y: 60, side: 'right', electricalType: 'analog', optional: true },
    { id: 'out2', name: 'Pin 7: OUT2 (Open-Collector)', shortLabel: 'OUT2', x: 120, y: 40, side: 'right', electricalType: 'output', optional: true },
    { id: 'vcc', name: 'Pin 8: VCC (2V–36V)', shortLabel: 'VCC', x: 120, y: 20, side: 'right', electricalType: 'power', maxVoltage: 36 },
  ],
  bomSpec: () => ({
    partName: 'LM393 Dual Differential Comparator (DIP-8)',
    partNumber: 'LM393P',
    valueLabel: 'Open-Collector 2–36V',
    category: 'Drivers & ICs',
    approxCostUsd: 0.3,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `393_sup_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 4500, pinAId: 'vcc', pinBId: 'gnd' },
      { kind: 'resistor', id: `393_1m_${instance.instanceId}`, nodeA: pinNetMap.in1m, nodeB: pinNetMap.gnd, resistance: 1_000_000, pinAId: 'in1m' },
      { kind: 'resistor', id: `393_1p_${instance.instanceId}`, nodeA: pinNetMap.in1p, nodeB: pinNetMap.gnd, resistance: 1_000_000, pinAId: 'in1p' },
    ];
    if (vcc >= 2.0) {
      const pullLow1 = (runtime.pinVoltages.in1p ?? 0) < (runtime.pinVoltages.in1m ?? 0);
      elements.push({ kind: 'resistor', id: `393_o1_${instance.instanceId}`, nodeA: pinNetMap.out1, nodeB: pinNetMap.gnd, resistance: pullLow1 ? 25 : 10_000_000, pinAId: 'out1', pinBId: 'gnd' });
      const pullLow2 = (runtime.pinVoltages.in2p ?? 0) < (runtime.pinVoltages.in2m ?? 0);
      elements.push({ kind: 'resistor', id: `393_o2_${instance.instanceId}`, nodeA: pinNetMap.out2, nodeB: pinNetMap.gnd, resistance: pullLow2 ? 25 : 10_000_000, pinAId: 'out2', pinBId: 'gnd' });
    }
    return elements;
  },
  getLiveReading: (runtime) => ({
    label: `OUT1 ${formatVoltage(runtime.pinVoltages.out1 ?? 0)}`,
    status: 'normal',
  }),
  checkerRules: [
    ({ instance, connectedPins, allWires, allParts }) => {
      const diagnostics: Diagnostic[] = [];
      if (connectedPins.out1) {
        const hasPullup = allWires.some((w) => {
          const otherId = w.from.partInstanceId === instance.instanceId ? w.to.partInstanceId : w.to.partInstanceId === instance.instanceId ? w.from.partInstanceId : null;
          if (!otherId) return false;
          const p = allParts.find((x) => x.instanceId === otherId);
          return p?.partId === 'resistor';
        });
        if (!hasPullup) {
          diagnostics.push({
            id: `lm393_pu_${instance.instanceId}`,
            severity: 'warning',
            title: 'LM393 Output Needs a Pull-Up Resistor',
            message: 'Pin 1 (OUT1) is open-collector — it only sinks to GND and floats when IN1+ > IN1-.',
            fixHint: 'Connect a 4.7kΩ–10kΩ resistor between OUT1 and VCC.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'out1' }],
            wireIds: [],
          });
        }
      }
      return diagnostics;
    },
  ],
  renderSvg: () => (
    <g>
      {[20, 40, 60, 80].map((y) => (
        <g key={y}>
          <rect x="0" y={y - 3} width="14" height="6" rx="2" fill="#cbd5e1" />
          <rect x="106" y={y - 3} width="14" height="6" rx="2" fill="#cbd5e1" />
        </g>
      ))}
      <rect x="13" y="8" width="94" height="84" rx="10" fill="#18181b" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
      <path d="M 52 8 A 8 8 0 0 0 68 8" fill="#09090b" stroke="rgba(255,255,255,0.28)" />
      <text x="60" y="53" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">LM393</text>
      <text x="19" y="22.5" fill="#cbd5e1" fontSize="6" fontFamily="JetBrains Mono, monospace">1 OUT1</text>
      <text x="19" y="42.5" fill="#cbd5e1" fontSize="6" fontFamily="JetBrains Mono, monospace">2 IN1-</text>
      <text x="19" y="62.5" fill="#cbd5e1" fontSize="6" fontFamily="JetBrains Mono, monospace">3 IN1+</text>
      <text x="19" y="82.5" fill="#2dd4bf" fontSize="6" fontFamily="JetBrains Mono, monospace">4 GND</text>
      <text x="101" y="22.5" textAnchor="end" fill="#fb923c" fontSize="6" fontFamily="JetBrains Mono, monospace">VCC 8</text>
      <text x="101" y="42.5" textAnchor="end" fill="#cbd5e1" fontSize="6" fontFamily="JetBrains Mono, monospace">OUT2 7</text>
      <text x="101" y="62.5" textAnchor="end" fill="#cbd5e1" fontSize="6" fontFamily="JetBrains Mono, monospace">IN2- 6</text>
      <text x="101" y="82.5" textAnchor="end" fill="#cbd5e1" fontSize="6" fontFamily="JetBrains Mono, monospace">IN2+ 5</text>
    </g>
  ),
};
