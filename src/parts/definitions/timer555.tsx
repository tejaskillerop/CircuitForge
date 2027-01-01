import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface Timer555Props extends Record<string, unknown> {
  outputHigh: boolean;
}

export const timer555Part: PartDefinition<Timer555Props> = {
  id: 'timer-555',
  name: '555 Timer IC',
  category: 'ic',
  description: 'Classic NE555 precision timer in DIP-8 package for astable oscillators, delays, and PWM.',
  pinoutNote:
    'Texas Instruments NE555P DIP-8 counter-clockwise datasheet pinout: 1 GND, 2 TRIG, 3 OUT, 4 RESET (left top-to-bottom), 5 CTRL, 6 THRES, 7 DISCH, 8 VCC (right bottom-to-top).',
  tags: ['555', 'timer', 'oscillator', 'ne555', 'dip-8', 'ic', 'pwm'],
  model3d: { kind: 'dip-ic' },
  width: 110,
  height: 100,
  defaultProps: {
    outputHigh: true,
  },
  propertySchema: [
    {
      key: 'outputHigh',
      label: 'Initial Output State',
      type: 'boolean',
    },
  ],
  pins: [
    { id: 'gnd', name: 'Pin 1: GND', shortLabel: 'GND', x: 0, y: 20, side: 'left', electricalType: 'ground' },
    { id: 'trig', name: 'Pin 2: Trigger (TRIG)', shortLabel: 'TRIG', x: 0, y: 40, side: 'left', electricalType: 'analog' },
    { id: 'out', name: 'Pin 3: Output (OUT)', shortLabel: 'OUT', x: 0, y: 60, side: 'left', electricalType: 'output', maxCurrentMa: 200 },
    { id: 'reset', name: 'Pin 4: Reset (RESET)', shortLabel: 'RST', x: 0, y: 80, side: 'left', electricalType: 'digital', optional: true },
    { id: 'vcc', name: 'Pin 8: Supply (VCC)', shortLabel: 'VCC', x: 110, y: 20, side: 'right', electricalType: 'power', maxVoltage: 16 },
    { id: 'disch', name: 'Pin 7: Discharge (DISCH)', shortLabel: 'DIS', x: 110, y: 40, side: 'right', electricalType: 'passive', optional: true },
    { id: 'thres', name: 'Pin 6: Threshold (THRES)', shortLabel: 'THR', x: 110, y: 60, side: 'right', electricalType: 'analog', optional: true },
    { id: 'ctrl', name: 'Pin 5: Control Voltage', shortLabel: 'CTL', x: 110, y: 80, side: 'right', electricalType: 'analog', optional: true },
  ],
  bomSpec: () => ({
    partName: 'NE555P Timer IC',
    partNumber: 'NE555P (DIP-8)',
    valueLabel: '4.5–16V / 200mA',
    category: 'Drivers & ICs',
    approxCostUsd: 0.3,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `555_sup_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1200, pinAId: 'vcc', pinBId: 'gnd' },
      { kind: 'resistor', id: `555_trig_${instance.instanceId}`, nodeA: pinNetMap.trig, nodeB: pinNetMap.gnd, resistance: 200_000, pinAId: 'trig' },
      { kind: 'resistor', id: `555_thr_${instance.instanceId}`, nodeA: pinNetMap.thres, nodeB: pinNetMap.gnd, resistance: 200_000, pinAId: 'thres' },
    ];
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    if (vcc >= 4) {
      const trigV = runtime.pinVoltages.trig ?? vcc;
      const thresV = runtime.pinVoltages.thres ?? 0;
      const high = trigV < vcc / 3 || (thresV < (2 * vcc) / 3 && Boolean(instance.props.outputHigh));
      elements.push({
        kind: 'voltage_source',
        id: `555_out_${instance.instanceId}`,
        posNode: pinNetMap.out,
        negNode: pinNetMap.gnd,
        voltage: high ? Math.max(0, vcc - 1.2) : 0.1,
        seriesResistance: 15,
        posPinId: 'out',
      });
    }
    return elements;
  },
  getLiveReading: (runtime) => ({
    label: `OUT ${formatVoltage(runtime.pinVoltages.out ?? 0)}`,
    status: (runtime.pinVoltages.vcc ?? 0) > 16 ? 'danger' : 'normal',
  }),
  checkerRules: [
    ({ instance, connectedPins, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      if (connectedPins.out && (!connectedPins.vcc || !connectedPins.gnd)) {
        diagnostics.push({
          id: `555_pwr_${instance.instanceId}`,
          severity: 'error',
          title: '555 Timer Missing Power or Ground',
          message: 'Pin 8 (VCC) and Pin 1 (GND) must both be wired for the 555 timer to run.',
          fixHint: 'Connect VCC to 5V–12V and GND to 0V.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [
            { partInstanceId: instance.instanceId, pinId: 'vcc' },
            { partInstanceId: instance.instanceId, pinId: 'gnd' },
          ],
          wireIds: [],
        });
      }
      const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if (vcc > 16) {
        diagnostics.push({
          id: `555_ov_${instance.instanceId}`,
          severity: 'error',
          title: '555 Timer Over-Voltage!',
          message: `Supply voltage (${formatVoltage(vcc)}) exceeds the NE555 16V absolute maximum.`,
          fixHint: 'Power the 555 timer from 5V–12V.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance }) => (
    <g>
      {[20, 40, 60, 80].map((y) => (
        <g key={y}>
          <rect x="0" y={y - 3.5} width="16" height="7" rx="1.5" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.5" />
          <rect x="94" y={y - 3.5} width="16" height="7" rx="1.5" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.5" />
        </g>
      ))}
      <rect x="13" y="6" width="84" height="88" rx="4" fill="#181b20" stroke="#0b0e14" strokeWidth="2.4" />
      <rect x="16" y="9" width="78" height="82" rx="2" fill="#232832" stroke="#334155" strokeWidth="1" />
      <path d="M 47 6 A 8 8 0 0 0 63 6" fill="#090d16" stroke="#0b0e14" strokeWidth="1.5" />
      <circle cx="22" cy="15" r="2.6" fill="#ff7a3d" stroke="#0b0e14" strokeWidth="1" />
      <text x="55" y="48" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
        NE555P
      </text>
      <text x="55" y="59" textAnchor="middle" fill="#94a3b8" fontSize="5.8" fontFamily="JetBrains Mono, monospace">
        DIP-8 TIMER
      </text>
      <text x="19" y="23" fill="#2dd4bf" fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">1 GND</text>
      <text x="19" y="43" fill="#cbd5e1" fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">2 TRG</text>
      <text x="19" y="63" fill="#fb923c" fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">3 OUT</text>
      <text x="19" y="83" fill="#cbd5e1" fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">4 RST</text>
      <text x="91" y="23" textAnchor="end" fill="#fb923c" fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">VCC 8</text>
      <text x="91" y="43" textAnchor="end" fill="#cbd5e1" fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">DIS 7</text>
      <text x="91" y="63" textAnchor="end" fill="#cbd5e1" fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">THR 6</text>
      <text x="91" y="83" textAnchor="end" fill="#cbd5e1" fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">CTL 5</text>
      <title>555 Timer {instance.instanceId}</title>
    </g>
  ),
};
