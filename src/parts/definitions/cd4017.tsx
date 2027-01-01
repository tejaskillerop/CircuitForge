import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface Cd4017Props extends Record<string, unknown> {
  activeStep: number;
}

export const cd4017Part: PartDefinition<Cd4017Props> = {
  id: 'cd4017',
  name: 'CD4017 Decade Counter',
  category: 'ic',
  description: 'CMOS 10-stage Johnson decade counter (DIP-16) with decoded sequential Q0–Q9 outputs.',
  pinoutNote:
    'TI CD4017BE DIP-16 datasheet pinout (note decoded Q outputs are NOT in sequential pin order!): 1 Q5, 2 Q1, 3 Q0, 4 Q2, 5 Q6, 6 Q7, 7 Q3, 8 VSS (GND) | 9 Q8, 10 Q4, 11 Q9, 12 CARRY_OUT, 13 CLK_INH, 14 CLK, 15 RESET, 16 VDD (3V–18V).',
  tags: ['cd4017', '4017', 'decade counter', 'chaser', 'dip-16', 'cmos', 'ic'],
  model3d: { kind: 'dip-ic' },
  width: 140,
  height: 180,
  defaultProps: { activeStep: 0 },
  propertySchema: [
    { key: 'activeStep', label: 'Active Decoded Step (0–9)', type: 'number', min: 0, max: 9, step: 1 },
  ],
  pins: [
    { id: 'q5', name: 'Pin 1: Q5', shortLabel: 'Q5', x: 0, y: 20, side: 'left', electricalType: 'output', optional: true },
    { id: 'q1', name: 'Pin 2: Q1', shortLabel: 'Q1', x: 0, y: 40, side: 'left', electricalType: 'output', optional: true },
    { id: 'q0', name: 'Pin 3: Q0', shortLabel: 'Q0', x: 0, y: 60, side: 'left', electricalType: 'output', optional: true },
    { id: 'q2', name: 'Pin 4: Q2', shortLabel: 'Q2', x: 0, y: 80, side: 'left', electricalType: 'output', optional: true },
    { id: 'q6', name: 'Pin 5: Q6', shortLabel: 'Q6', x: 0, y: 100, side: 'left', electricalType: 'output', optional: true },
    { id: 'q7', name: 'Pin 6: Q7', shortLabel: 'Q7', x: 0, y: 120, side: 'left', electricalType: 'output', optional: true },
    { id: 'q3', name: 'Pin 7: Q3', shortLabel: 'Q3', x: 0, y: 140, side: 'left', electricalType: 'output', optional: true },
    { id: 'gnd', name: 'Pin 8: VSS (GND)', shortLabel: 'VSS', x: 0, y: 160, side: 'left', electricalType: 'ground' },

    { id: 'q8', name: 'Pin 9: Q8', shortLabel: 'Q8', x: 140, y: 160, side: 'right', electricalType: 'output', optional: true },
    { id: 'q4', name: 'Pin 10: Q4', shortLabel: 'Q4', x: 140, y: 140, side: 'right', electricalType: 'output', optional: true },
    { id: 'q9', name: 'Pin 11: Q9', shortLabel: 'Q9', x: 140, y: 120, side: 'right', electricalType: 'output', optional: true },
    { id: 'co', name: 'Pin 12: CARRY OUT (÷10)', shortLabel: 'CO', x: 140, y: 100, side: 'right', electricalType: 'output', optional: true },
    { id: 'clkinh', name: 'Pin 13: CLOCK INHIBIT', shortLabel: 'INH', x: 140, y: 80, side: 'right', electricalType: 'digital', optional: true },
    { id: 'clk', name: 'Pin 14: CLOCK (Rising Edge)', shortLabel: 'CLK', x: 140, y: 60, side: 'right', electricalType: 'digital', optional: true },
    { id: 'reset', name: 'Pin 15: RESET (Active-HIGH)', shortLabel: 'RST', x: 140, y: 40, side: 'right', electricalType: 'digital', optional: true },
    { id: 'vcc', name: 'Pin 16: VDD (3V–18V)', shortLabel: 'VDD', x: 140, y: 20, side: 'right', electricalType: 'power', maxVoltage: 18 },
  ],
  bomSpec: () => ({
    partName: 'CD4017BE Decade Counter (DIP-16)',
    partNumber: 'CD4017BE',
    valueLabel: '10-Stage CMOS 3–18V',
    category: 'Drivers & ICs',
    approxCostUsd: 0.45,
  }),
  onCanvasInteract: (instance, action) => {
    if (action.type === 'toggle') {
      return { activeStep: (Number(instance.props.activeStep ?? 0) + 1) % 10 };
    }
    return undefined;
  },
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const step = Math.max(0, Math.min(9, Math.round(Number(instance.props.activeStep ?? 0))));
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `4017_sup_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 5000, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    for (const inp of ['clk', 'clkinh', 'reset']) {
      elements.push({ kind: 'resistor', id: `4017_${inp}_${instance.instanceId}`, nodeA: pinNetMap[inp], nodeB: pinNetMap.gnd, resistance: 1_000_000, pinAId: inp });
    }
    if (vcc >= 3.0) {
      for (let q = 0; q <= 9; q++) {
        elements.push({ kind: 'voltage_source', id: `4017_q${q}_${instance.instanceId}`, posNode: pinNetMap[`q${q}`], negNode: pinNetMap.gnd, voltage: q === step ? vcc : 0, seriesResistance: 40, posPinId: `q${q}` });
      }
      elements.push({ kind: 'voltage_source', id: `4017_co_${instance.instanceId}`, posNode: pinNetMap.co, negNode: pinNetMap.gnd, voltage: step < 5 ? vcc : 0, seriesResistance: 40, posPinId: 'co' });
    }
    return elements;
  },
  getLiveReading: (runtime, props) => ({
    label: `Q${props.activeStep} HIGH (${formatVoltage(runtime.pinVoltages.vcc ?? 0)})`,
    status: (runtime.pinVoltages.vcc ?? 0) > 18 ? 'danger' : 'normal',
  }),
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if (vcc > 18) {
        diagnostics.push({
          id: `4017_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'CD4017 Over-Voltage!',
          message: `VDD (${formatVoltage(vcc)}) exceeds the 18V rating of CD4017BE.`,
          fixHint: 'Use a 5V–12V supply.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance }) => {
    const left = ['1 Q5', '2 Q1', '3 Q0', '4 Q2', '5 Q6', '6 Q7', '7 Q3', '8 VSS'];
    const right = ['VDD 16', 'RST 15', 'CLK 14', 'INH 13', 'CO 12', 'Q9 11', 'Q4 10', 'Q8 9'];
    return (
      <g className="cursor-pointer">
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
        <text x="70" y="88" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">CD4017</text>
        <text x="70" y="101" textAnchor="middle" fill="#fb923c" fontSize="7" fontFamily="JetBrains Mono, monospace">STEP Q{instance.props.activeStep}</text>
      </g>
    );
  },
};
