import { Diagnostic, MnaElement, PartDefinition } from '../types';

export interface SevenSegmentProps extends Record<string, unknown> {
  color: 'red' | 'green' | 'amber';
}

const SEGMENTS: Array<{ id: 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'dp'; name: string }> = [
  { id: 'a', name: 'Pin 7: Segment A (Top)' },
  { id: 'b', name: 'Pin 6: Segment B (Top Right)' },
  { id: 'c', name: 'Pin 4: Segment C (Bottom Right)' },
  { id: 'd', name: 'Pin 2: Segment D (Bottom)' },
  { id: 'e', name: 'Pin 1: Segment E (Bottom Left)' },
  { id: 'f', name: 'Pin 9: Segment F (Top Left)' },
  { id: 'g', name: 'Pin 10: Segment G (Middle)' },
  { id: 'dp', name: 'Pin 5: Decimal Point (DP)' },
];

export const sevenSegmentPart: PartDefinition<SevenSegmentProps> = {
  id: 'seven-segment',
  name: '7-Segment Display',
  category: 'output',
  description: '5161AS Common-Cathode 10-pin DIP 7-segment LED display with segments A–G and DP.',
  pinoutNote:
    'Standard 0.56" 10-pin Common-Cathode (5161AS) DIP footprint: Bottom 1–5 left-to-right (E, D, COM, C, DP); Top 10–6 left-to-right (G, F, COM, A, B). Both COM pins (3 & 8) are internally bridged. Every illuminated segment needs a current-limiting resistor (~220Ω–330Ω).',
  tags: ['7-segment', 'seven segment', 'display', 'led', 'digit', '5161as'],
  model3d: { kind: 'seven-segment' },
  width: 110,
  height: 110,
  defaultProps: {
    color: 'red',
  },
  propertySchema: [
    {
      key: 'color',
      label: 'LED Color',
      type: 'select',
      options: [
        { label: 'Red (2.0V Vf)', value: 'red' },
        { label: 'Green (2.2V Vf)', value: 'green' },
        { label: 'Amber (2.1V Vf)', value: 'amber' },
      ],
    },
  ],
  pins: [
    // Top row left-to-right: 10(G), 9(F), 8(COM), 7(A), 6(B)
    { id: 'g', name: 'Pin 10: Segment G (Middle)', shortLabel: 'G', x: 15, y: 0, side: 'top', electricalType: 'passive', optional: true, maxCurrentMa: 25 },
    { id: 'f', name: 'Pin 9: Segment F (Top-Left)', shortLabel: 'F', x: 35, y: 0, side: 'top', electricalType: 'passive', optional: true, maxCurrentMa: 25 },
    { id: 'com', name: 'Pin 8: Common Cathode (-)', shortLabel: 'COM', x: 55, y: 0, side: 'top', electricalType: 'ground' },
    { id: 'a', name: 'Pin 7: Segment A (Top)', shortLabel: 'A', x: 75, y: 0, side: 'top', electricalType: 'passive', optional: true, maxCurrentMa: 25 },
    { id: 'b', name: 'Pin 6: Segment B (Top-Right)', shortLabel: 'B', x: 95, y: 0, side: 'top', electricalType: 'passive', optional: true, maxCurrentMa: 25 },

    // Bottom row left-to-right: 1(E), 2(D), 3(COM), 4(C), 5(DP)
    { id: 'e', name: 'Pin 1: Segment E (Bottom-Left)', shortLabel: 'E', x: 15, y: 110, side: 'bottom', electricalType: 'passive', optional: true, maxCurrentMa: 25 },
    { id: 'd', name: 'Pin 2: Segment D (Bottom)', shortLabel: 'D', x: 35, y: 110, side: 'bottom', electricalType: 'passive', optional: true, maxCurrentMa: 25 },
    { id: 'com2', name: 'Pin 3: Common Cathode (-)', shortLabel: 'COM', x: 55, y: 110, side: 'bottom', electricalType: 'ground', optional: true },
    { id: 'c', name: 'Pin 4: Segment C (Bottom-Right)', shortLabel: 'C', x: 75, y: 110, side: 'bottom', electricalType: 'passive', optional: true, maxCurrentMa: 25 },
    { id: 'dp', name: 'Pin 5: Decimal Point (DP)', shortLabel: 'DP', x: 95, y: 110, side: 'bottom', electricalType: 'passive', optional: true, maxCurrentMa: 25 },
  ],
  bomSpec: (props) => ({
    partName: `0.56" 7-Segment LED Display (${props.color}, CC)`,
    partNumber: '5161AS',
    valueLabel: 'Common Cathode 10-Pin',
    category: 'Output',
    approxCostUsd: 0.75,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const vf = instance.props.color === 'green' ? 2.2 : instance.props.color === 'amber' ? 2.1 : 2.0;
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `seg_com_${instance.instanceId}`, nodeA: pinNetMap.com, nodeB: pinNetMap.com2, resistance: 0.01, pinAId: 'com', pinBId: 'com2' },
    ];
    for (const seg of SEGMENTS) {
      elements.push({
        kind: 'diode',
        id: `seg_${seg.id}_${instance.instanceId}`,
        anodeNode: pinNetMap[seg.id],
        cathodeNode: pinNetMap.com,
        forwardVoltage: vf,
        onResistance: 1.0,
        anodePinId: seg.id,
        cathodePinId: 'com',
      });
    }
    return elements;
  },
  getLiveReading: (runtime) => {
    const litCount = SEGMENTS.filter((s) => Math.max(0, -(runtime.pinCurrents[s.id] ?? 0)) * 1000 > 1).length;
    const maxMa = Math.max(...SEGMENTS.map((s) => Math.max(0, -(runtime.pinCurrents[s.id] ?? 0)) * 1000));
    return {
      label: `${litCount}/8 segments lit${maxMa > 25 ? ' (OVERCURRENT!)' : ''}`,
      status: maxMa > 25 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      for (const seg of SEGMENTS) {
        const ma = Math.max(0, -(runtime.pinCurrents[seg.id] ?? 0)) * 1000;
        if (ma > 25) {
          diagnostics.push({
            id: `seg_oc_${instance.instanceId}_${seg.id}`,
            severity: 'error',
            title: `7-Segment Pin "${seg.id.toUpperCase()}" Needs a Resistor!`,
            message: `Segment ${seg.id.toUpperCase()} is drawing ${ma.toFixed(1)} mA (max 25 mA per segment).`,
            fixHint: `Place a 220Ω–330Ω current-limiting resistor in series with segment ${seg.id.toUpperCase()}.`,
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: seg.id }],
            wireIds: [],
          });
        }
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const colorMap = { red: '#ef4444', green: '#22c55e', amber: '#f59e0b' } as const;
    const onColor = colorMap[instance.props.color ?? 'red'];
    const segColor = (id: string) => {
      const ma = Math.max(0, -(runtime.pinCurrents[id] ?? 0)) * 1000;
      return isRunning && ma > 1.2 ? onColor : '#334155';
    };
    return (
      <g>
        {/* Top & Bottom 2.54mm DIP Pin Headers */}
        {[15, 35, 55, 75, 95].map((x) => (
          <g key={x}>
            <rect x={x - 3} y="0" width="6" height="10" rx="1" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.2" />
            <rect x={x - 3} y="100" width="6" height="10" rx="1" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.2" />
          </g>
        ))}
        {/* Matte Grey Plastic 5161AS Bezel & Charcoal Faceplate */}
        <rect x="7" y="7" width="96" height="96" rx="5" fill="#334155" stroke="#0b0e14" strokeWidth="2.4" />
        <rect x="12" y="12" width="86" height="86" rx="3" fill="#181b20" stroke="#0b0e14" strokeWidth="1.6" />
        {/* Segment Bars with Dark Recessed Edge */}
        <polygon points="36,22 72,22 68,28 40,28" fill={segColor('a')} stroke="#090d16" strokeWidth="1" />
        <polygon points="73,24 77,28 74,50 68,47 70,29" fill={segColor('b')} stroke="#090d16" strokeWidth="1" />
        <polygon points="69,56 75,53 71,79 66,83 64,77" fill={segColor('c')} stroke="#090d16" strokeWidth="1" />
        <polygon points="32,80 65,80 61,86 35,86" fill={segColor('d')} stroke="#090d16" strokeWidth="1" />
        <polygon points="29,56 35,59 32,78 26,82 28,58" fill={segColor('e')} stroke="#090d16" strokeWidth="1" />
        <polygon points="34,24 39,28 36,48 30,50 32,27" fill={segColor('f')} stroke="#090d16" strokeWidth="1" />
        <polygon points="36,51 67,51 63,56 38,56" fill={segColor('g')} stroke="#090d16" strokeWidth="1" />
        <circle cx="82" cy="82" r="4" fill={segColor('dp')} stroke="#090d16" strokeWidth="1" />
        {/* Pin Labels */}
        <text x="15" y="19" textAnchor="middle" fill="#cbd5e1" fontSize="5.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">G</text>
        <text x="35" y="19" textAnchor="middle" fill="#cbd5e1" fontSize="5.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">F</text>
        <text x="55" y="19" textAnchor="middle" fill="#2dd4bf" fontSize="5.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">COM</text>
        <text x="75" y="19" textAnchor="middle" fill="#cbd5e1" fontSize="5.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">A</text>
        <text x="95" y="19" textAnchor="middle" fill="#cbd5e1" fontSize="5.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">B</text>
        <text x="15" y="96" textAnchor="middle" fill="#cbd5e1" fontSize="5.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">E</text>
        <text x="35" y="96" textAnchor="middle" fill="#cbd5e1" fontSize="5.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">D</text>
        <text x="55" y="96" textAnchor="middle" fill="#2dd4bf" fontSize="5.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">COM</text>
        <text x="75" y="96" textAnchor="middle" fill="#cbd5e1" fontSize="5.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">C</text>
        <text x="95" y="96" textAnchor="middle" fill="#cbd5e1" fontSize="5.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">DP</text>
      </g>
    );
  },
};
