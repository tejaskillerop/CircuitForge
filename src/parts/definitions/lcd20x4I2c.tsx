import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: 'VCC (+5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'sda', name: 'SDA (I2C Data)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL (I2C Clock)', shortLabel: 'SCL', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'left', fixedCoord: 0, startOffset: 24, pitch: 18 }
);

export const lcd20x4I2cPart: PartDefinition = {
  id: 'lcd-20x4-i2c',
  name: '20×4 I2C Character LCD',
  category: 'output',
  description: '20-column × 4-row character LCD with PCF8574 I2C backpack (GND, VCC, SDA, SCL).',
  pinoutNote: '2004A LCD + PCF8574 I2C 4-pin header: GND, VCC (5V), SDA, SCL. Simplified model.',
  tags: ['lcd', '20x4', '2004', 'i2c', 'display', 'output'],
  width: 176,
  height: 102,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: '20×4 Character LCD w/ I2C Backpack (2004A)',
    partNumber: 'LCD2004-I2C',
    valueLabel: '5V I2C 0x27',
    category: 'LEDs & Displays',
    approxCostUsd: 6.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `lcd204_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 220, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: (runtime) => ({
    label: (runtime.pinVoltages.vcc ?? 0) >= 4.2 ? '20×4 Active (Sim)' : 'No 5V',
    status: 'normal',
  }),
  renderSvg: ({ runtime, isRunning }) => {
    const lit = isRunning && (runtime.pinVoltages.vcc ?? 0) >= 4.0;
    return (
      <g>
        <rect x={8} y={6} width={160} height={90} rx={6} fill="#14532d" stroke="#0f172a" strokeWidth={2.4} />
        <rect x={22} y={16} width={132} height={70} rx={3} fill={lit ? '#22c55e' : '#1e293b'} stroke="#0f172a" strokeWidth={1.6} />
        <text x={88} y={44} textAnchor="middle" fill={lit ? '#052e16' : '#64748b'} fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">CircuitForge 20×4</text>
        <text x={88} y={58} textAnchor="middle" fill={lit ? '#052e16' : '#64748b'} fontSize={7.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">I2C 0x27 READY</text>
      </g>
    );
  },
};
