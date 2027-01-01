import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface UltrasonicProps extends Record<string, unknown> {
  distanceCm: number;
}

export const ultrasonicHcsr04Part: PartDefinition<UltrasonicProps> = {
  id: 'ultrasonic-hcsr04',
  name: 'HC-SR04 Ultrasonic',
  category: 'input',
  description: 'Ultrasonic ranging sonar (2–400 cm) with VCC, TRIG, ECHO, and GND 4-pin header.',
  pinoutNote:
    'Standard HC-SR04 front transducer view (bottom 4-pin header left-to-right): 1 = VCC (5V), 2 = TRIG (Input), 3 = ECHO (Output pulse), 4 = GND. Behavioral DC model scales ECHO voltage proportionally to target distance (2–400 cm) while real hardware emits 58 µs/cm timed pulses.',
  tags: ['ultrasonic', 'hc-sr04', 'sonar', 'distance', 'sensor', 'robot'],
  model3d: { kind: 'ultrasonic-hcsr04' },
  width: 120,
  height: 85,
  defaultProps: {
    distanceCm: 45,
  },
  propertySchema: [
    { key: 'distanceCm', label: 'Target Distance', type: 'number', unit: 'cm', min: 2, max: 400, step: 5 },
  ],
  pins: [
    { id: 'vcc', name: 'Pin 1: VCC (+5V)', shortLabel: 'VCC', x: 30, y: 85, side: 'bottom', electricalType: 'power', maxVoltage: 5.5 },
    { id: 'trig', name: 'Pin 2: TRIG (Trigger Input)', shortLabel: 'TRIG', x: 50, y: 85, side: 'bottom', electricalType: 'digital' },
    { id: 'echo', name: 'Pin 3: ECHO (Echo Output)', shortLabel: 'ECHO', x: 70, y: 85, side: 'bottom', electricalType: 'output' },
    { id: 'gnd', name: 'Pin 4: GND (0V)', shortLabel: 'GND', x: 90, y: 85, side: 'bottom', electricalType: 'ground' },
  ],
  bomSpec: () => ({
    partName: 'HC-SR04 Ultrasonic Distance Sensor',
    partNumber: 'HC-SR04',
    valueLabel: '5V • 2–400cm',
    category: 'Input',
    approxCostUsd: 1.8,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const hasPrevPass = runtime.pinVoltages.vcc !== undefined;
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const powered = hasPrevPass ? vcc >= 4.2 && vcc <= 5.8 : true;
    const dist = Math.max(2, Math.min(400, Number(instance.props.distanceCm ?? 45)));
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `sr04_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 330, pinAId: 'vcc', pinBId: 'gnd' },
      { kind: 'resistor', id: `sr04_trig_${instance.instanceId}`, nodeA: pinNetMap.trig, nodeB: pinNetMap.gnd, resistance: 50_000, pinAId: 'trig' },
    ];
    if (powered) {
      elements.push({
        kind: 'voltage_source',
        id: `sr04_echo_${instance.instanceId}`,
        posNode: pinNetMap.echo,
        negNode: pinNetMap.gnd,
        voltage: Math.min(5.0, (dist / 400) * 5.0),
        seriesResistance: 100,
        posPinId: 'echo',
      });
    } else {
      elements.push({ kind: 'resistor', id: `sr04_echo_off_${instance.instanceId}`, nodeA: pinNetMap.echo, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'echo' });
    }
    return elements;
  },
  getLiveReading: (runtime, props) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc >= 4.2 ? `${props.distanceCm} cm (${Math.round(Number(props.distanceCm ?? 45) * 58)}µs)` : 'Unpowered (<4.5V)',
      status: vcc > 5.5 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, connectedPins, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if ((connectedPins.trig || connectedPins.echo) && (!connectedPins.vcc || !connectedPins.gnd)) {
        diagnostics.push({
          id: `sr04_pwr_${instance.instanceId}`,
          severity: 'error',
          title: 'HC-SR04 Power or Ground Missing',
          message: 'HC-SR04 requires 5V on VCC (Pin 1) and 0V on GND (Pin 4) to transmit ultrasonic bursts.',
          fixHint: 'Connect VCC to Arduino 5V and GND to ground.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [
            { partInstanceId: instance.instanceId, pinId: 'vcc' },
            { partInstanceId: instance.instanceId, pinId: 'gnd' },
          ],
          wireIds: [],
        });
      }
      if (vcc > 5.5) {
        diagnostics.push({
          id: `sr04_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'HC-SR04 Over-Voltage!',
          message: `Supply voltage (${formatVoltage(vcc)}) exceeds the 5.5V limit of the HC-SR04.`,
          fixHint: 'Use a regulated 5V rail instead of a 9V+ battery.',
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
      {[30, 50, 70, 90].map((x) => (
        <g key={x}>
          <line x1={x} y1="62" x2={x} y2="85" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
          <line x1={x} y1="62" x2={x} y2="85" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}
      <rect x="6" y="6" width="108" height="58" rx="4" fill="#1e3a8a" stroke="#0b0e14" strokeWidth="2.4" />
      <circle cx="12" cy="12" r="2.8" fill="#d97706" stroke="#0b0e14" strokeWidth="1" />
      <circle cx="108" cy="12" r="2.8" fill="#d97706" stroke="#0b0e14" strokeWidth="1" />
      <circle cx="12" cy="58" r="2.8" fill="#d97706" stroke="#0b0e14" strokeWidth="1" />
      <circle cx="108" cy="58" r="2.8" fill="#d97706" stroke="#0b0e14" strokeWidth="1" />
      {/* Dual Stamped Aluminum Mesh Transducer Barrels (T & R) */}
      <circle cx="32" cy="35" r="18" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="2.2" />
      <circle cx="32" cy="35" r="12.5" fill="#1e293b" stroke="#0b0e14" strokeWidth="1.4" />
      <circle cx="32" cy="35" r="4" fill="#475569" />
      <circle cx="88" cy="35" r="18" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="2.2" />
      <circle cx="88" cy="35" r="12.5" fill="#1e293b" stroke="#0b0e14" strokeWidth="1.4" />
      <circle cx="88" cy="35" r="4" fill="#475569" />
      {/* 4.000 MHz Metal Oscillator Crystal */}
      <rect x="50" y="12" width="20" height="8.5" rx="3" fill="#e2e8f0" stroke="#0b0e14" strokeWidth="1.5" />
      <text x="60" y="38" textAnchor="middle" fill="#fde047" fontSize="6.8" fontWeight="800" fontFamily="JetBrains Mono, monospace">
        {instance.props.distanceCm}cm
      </text>
      <text x="30" y="77" textAnchor="middle" fill="#fb923c" fontSize="5.8" fontWeight="800">VCC</text>
      <text x="50" y="77" textAnchor="middle" fill="#e2e8f0" fontSize="5.8" fontWeight="800">TRIG</text>
      <text x="70" y="77" textAnchor="middle" fill="#38bdf8" fontSize="5.8" fontWeight="800">ECHO</text>
      <text x="90" y="77" textAnchor="middle" fill="#2dd4bf" fontSize="5.8" fontWeight="800">GND</text>
    </g>
  ),
};
