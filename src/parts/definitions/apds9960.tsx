import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: Broadcom APDS-9960 Gesture, RGB & Proximity Sensor (6-pin)
 */
const PINS = buildSingleRowPins(
  [
    { id: 'vl', name: 'VL (IR LED Power 3.3V)', shortLabel: 'VL', type: 'power', maxV: 3.6 },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: 'VCC (2.4V–3.6V Strictly)', shortLabel: 'VCC', type: 'power', maxV: 3.6, optional: false },
    { id: 'sda', name: 'SDA (I2C Data 0x39)', shortLabel: 'SDA', type: 'digital', maxV: 3.6 },
    { id: 'scl', name: 'SCL (I2C Clock 0x39)', shortLabel: 'SCL', type: 'digital', maxV: 3.6 },
    { id: 'int', name: 'INT (Active-LOW Interrupt)', shortLabel: 'INT', type: 'output', maxV: 3.6 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 22, pitch: 18 }
);

export const apds9960Part: PartDefinition<{ gesture: 'NONE' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' }> = {
  id: 'apds9960',
  name: 'APDS-9960 Gesture Sensor',
  category: 'input',
  description: 'Broadcom APDS-9960 optical directional gesture, proximity, and RGB ambient light sensor (3.3V I2C 0x39).',
  pinoutNote:
    'Datasheet Ref: APDS-9960 6-pin module (VL, GND, VCC, SDA, SCL, INT). Strictly 3.3V (2.4–3.6V). Flagged if powered at 5V. Simplified gesture simulation.',
  tags: ['apds9960', 'gesture', 'rgb', 'proximity', 'i2c', '3.3v', 'sensor'],
  width: 134,
  height: 96,
  defaultProps: { gesture: 'UP' },
  propertySchema: [
    {
      key: 'gesture',
      label: 'Simulated Gesture',
      type: 'select',
      options: [
        { label: 'Swipe UP', value: 'UP' },
        { label: 'Swipe DOWN', value: 'DOWN' },
        { label: 'Swipe LEFT', value: 'LEFT' },
        { label: 'Swipe RIGHT', value: 'RIGHT' },
        { label: 'Idle (NONE)', value: 'NONE' },
      ],
    },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: 'APDS-9960 Gesture & RGB Sensor',
    partNumber: 'GY-9960-APDS',
    valueLabel: '3.3V • I2C 0x39',
    category: 'Sensors',
    approxCostUsd: 2.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `apds_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 380, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: (runtime, props) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc > 3.6 ? `OVERVOLT ${vcc.toFixed(1)}V!` : vcc >= 2.4 ? `GESTURE: ${props.gesture}` : 'Unpowered',
      status: vcc > 3.6 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if (vcc > 3.6) {
        return [
          {
            id: `apds_ov_${instance.instanceId}`,
            severity: 'error',
            title: 'APDS-9960 Exceeded 3.6V Max!',
            message: `APDS-9960 is rated for 2.4V–3.6V but receives ${vcc.toFixed(2)}V.`,
            fixHint: 'Move VCC wire from 5V to a regulated 3.3V pin.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
            wireIds: [],
          },
        ];
      }
      return [];
    },
  ],
  renderSvg: ({ instance }) => (
    <g>
      <rect x={10} y={10} width={114} height={74} rx={5} fill="#6b21a8" stroke="#0b0e14" strokeWidth={2.4} />
      <circle cx={19} cy={20} r={3.2} fill="#d97706" stroke="#0b0e14" strokeWidth={1} />
      <circle cx={115} cy={20} r={3.2} fill="#d97706" stroke="#0b0e14" strokeWidth={1} />
      {/* 8-Pin LGA Dual Aperture Optical Window */}
      <rect x={44} y={24} width={46} height={26} rx={3} fill="#181b20" stroke="#0b0e14" strokeWidth={2} />
      <circle cx={57} cy={37} r={5} fill="#312e81" stroke="#c084fc" strokeWidth={1.2} />
      <circle cx={77} cy={37} r={5} fill="#090d16" stroke="#38bdf8" strokeWidth={1.2} />
      <text x={67} y={67} textAnchor="middle" fill="#f8fafc" fontSize={6.8} fontWeight={800} fontFamily="JetBrains Mono, monospace">
        APDS9960 • {String(instance.props.gesture)}
      </text>
    </g>
  ),
};
