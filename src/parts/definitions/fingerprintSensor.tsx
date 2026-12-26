import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: R307 / AS608 Optical Fingerprint Sensor Module (6-Pin UART)
 */
const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'Pin 1: VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'tx', name: 'Pin 2: TX (UART Out)', shortLabel: 'TX', type: 'digital' },
    { id: 'rx', name: 'Pin 3: RX (UART In)', shortLabel: 'RX', type: 'digital' },
    { id: 'gnd', name: 'Pin 4: GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'tch', name: 'Pin 5: TCH (Touch Wake Out)', shortLabel: 'TCH', type: 'output' },
    { id: 'va', name: 'Pin 6: VA (Touch Power 3.3V)', shortLabel: 'VA', type: 'power', maxV: 5.5 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 108, startOffset: 18, pitch: 15 }
);

export const fingerprintSensorPart: PartDefinition<{ fingerDetected: boolean }> = {
  id: 'fingerprint-sensor',
  name: 'Fingerprint Sensor (AS608)',
  category: 'input',
  description: 'AS608 / R307 optical fingerprint scanner with illuminated prism window and UART + Touch Wake (TCH) output.',
  pinoutNote:
    'Datasheet Ref: AS608/R307 6-pin UART connector (VCC, TX, RX, GND, TCH, VA). Note: Bare AS608 uses 3.3V UART/VCC while R307 tolerates up to 5V. Simplified match/touch simulation.',
  tags: ['fingerprint', 'as608', 'r307', 'biometric', 'uart', 'sensor'],
  width: 112,
  height: 108,
  defaultProps: { fingerDetected: false },
  propertySchema: [{ key: 'fingerDetected', label: 'Finger Placed on Prism', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'AS608 Optical Fingerprint Sensor',
    partNumber: 'AS608-OPT',
    valueLabel: '3.3–5V • UART 57600bps',
    category: 'Sensors',
    approxCostUsd: 7.5,
  }),
  onCanvasInteract: (instance, action) => {
    if (action.type === 'toggle') return { fingerDetected: !instance.props.fingerDetected };
    return undefined;
  },
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const active = vcc >= 3.0 && Boolean(instance.props.fingerDetected);
    return [
      { kind: 'resistor', id: `fp_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 120, pinAId: 'vcc', pinBId: 'gnd' },
      {
        kind: 'voltage_source',
        id: `fp_tch_${instance.instanceId}`,
        posNode: pinNetMap.tch,
        negNode: pinNetMap.gnd,
        voltage: active ? 3.3 : 0,
        seriesResistance: 50,
        posPinId: 'tch',
      },
    ];
  },
  getLiveReading: (runtime, props) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc >= 3.0 ? (props.fingerDetected ? 'MATCH ID #1' : 'WAITING FINGER') : 'Unpowered',
      status: vcc > 5.5 ? 'danger' : 'normal',
    };
  },
  renderSvg: ({ instance, isRunning, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const powered = isRunning && vcc >= 3.0;
    const hit = Boolean(instance.props.fingerDetected);
    return (
      <g className="cursor-pointer">
        <rect x={10} y={8} width={92} height={90} rx={5} fill="#181b20" stroke="#0b0e14" strokeWidth={2.4} />
        {/* Beveled Optical Prism Window */}
        <rect x={22} y={16} width={68} height={54} rx={4} fill="#334155" stroke="#0b0e14" strokeWidth={2} />
        <rect x={27} y={21} width={58} height={44} rx={2} fill={powered ? (hit ? '#10b981' : '#0284c7') : '#0f172a'} />
        {/* Subtle Fingerprint Whirls */}
        <g fill="none" stroke={powered ? '#e0f2fe' : '#475569'} strokeWidth={1.4}>
          <ellipse cx={56} cy={43} rx={7} ry={10} />
          <ellipse cx={56} cy={43} rx={12} ry={16} />
          <ellipse cx={56} cy={43} rx={17} ry={20} />
        </g>
        <text x={56} y={88} textAnchor="middle" fill="#e2e8f0" fontSize={6.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">
          AS608 OPTICAL
        </text>
      </g>
    );
  },
};
