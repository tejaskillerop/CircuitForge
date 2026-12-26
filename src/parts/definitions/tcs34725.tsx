import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: ams TCS34725 RGB Color Light Sensor Module (7-Pin Adafruit/Waveshare Layout)
 */
const PINS = buildSingleRowPins(
  [
    { id: 'led', name: 'LED Illumination Control', shortLabel: 'LED', type: 'digital' },
    { id: 'int', name: 'INT Interrupt Out', shortLabel: 'INT', type: 'output' },
    { id: 'sda', name: 'SDA (I2C Data 0x29)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL (I2C Clock 0x29)', shortLabel: 'SCL', type: 'digital' },
    { id: '3v3', name: '3V3 Output (Onboard LDO)', shortLabel: '3V3', type: 'power', maxV: 3.6 },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vin', name: 'VIN (3.3V–5V Power)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 18, pitch: 15 }
);

export const tcs34725Part: PartDefinition<{ targetColor: 'Red' | 'Green' | 'Blue' | 'Amber' }> = {
  id: 'tcs34725',
  name: 'TCS34725 Color Sensor',
  category: 'input',
  description: 'IR-filtered RGBC color light-to-digital breakout with 4150K white illumination LED and 3.3V/5V I2C (0x29).',
  pinoutNote:
    'Datasheet Ref: TCS34725 7-pin breakout (LED, INT, SDA, SCL, 3V3, GND, VIN). Includes onboard 3.3V regulator & I2C level translation. Simplified RGB sensing model.',
  tags: ['tcs34725', 'color', 'rgb', 'sensor', 'light', 'i2c'],
  width: 126,
  height: 96,
  defaultProps: { targetColor: 'Red' },
  propertySchema: [
    {
      key: 'targetColor',
      label: 'Target Surface Color',
      type: 'select',
      options: [
        { label: 'Red Surface', value: 'Red' },
        { label: 'Green Surface', value: 'Green' },
        { label: 'Blue Surface', value: 'Blue' },
        { label: 'Amber Surface', value: 'Amber' },
      ],
    },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: 'TCS34725 RGB Color Sensor Breakout',
    partNumber: 'ADA-TCS34725',
    valueLabel: '3.3–5V • IR-Filtered I2C',
    category: 'Sensors',
    approxCostUsd: 4.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `tcs_pwr_${instance.instanceId}`, nodeA: pinNetMap.vin, nodeB: pinNetMap.gnd, resistance: 250, pinAId: 'vin', pinBId: 'gnd' },
    { kind: 'voltage_source', id: `tcs_3v3_${instance.instanceId}`, posNode: pinNetMap['3v3'], negNode: pinNetMap.gnd, voltage: 3.3, seriesResistance: 10, posPinId: '3v3' },
  ],
  getLiveReading: (runtime, props) => {
    const vin = (runtime.pinVoltages.vin ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vin >= 3.0 ? `RGB [${props.targetColor}] • 0x29` : 'Unpowered',
      status: vin > 5.5 ? 'danger' : 'normal',
    };
  },
  renderSvg: ({ instance, isRunning, runtime }) => {
    const vin = (runtime.pinVoltages.vin ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const ledLow = (runtime.pinVoltages.led ?? 3.3) < 0.8 && vin >= 3.0;
    const whiteLit = isRunning && vin >= 3.0 && !ledLow;
    const swatch = { Red: '#ef4444', Green: '#22c55e', Blue: '#3b82f6', Amber: '#f59e0b' }[instance.props.targetColor ?? 'Red'];
    return (
      <g>
        <rect x={8} y={10} width={110} height={74} rx={5} fill="#1d4ed8" stroke="#0b0e14" strokeWidth={2.4} />
        <circle cx={18} cy={47} r={3.5} fill="#d97706" stroke="#0b0e14" strokeWidth={1.1} />
        <circle cx={108} cy={47} r={3.5} fill="#d97706" stroke="#0b0e14" strokeWidth={1.1} />
        {/* Warm White 4150K SMD LED + RGBC Optical IC */}
        <rect x={38} y={28} width={14} height={14} rx={2} fill={whiteLit ? '#fef9c3' : '#ca8a04'} stroke="#0b0e14" strokeWidth={1.5} />
        <rect x={62} y={26} width={22} height={22} rx={2} fill="#181b20" stroke="#0b0e14" strokeWidth={1.8} />
        <circle cx={73} cy={37} r={5} fill={swatch} stroke="#f8fafc" strokeWidth={1} />
        <text x={63} y={67} textAnchor="middle" fill="#f8fafc" fontSize={6.6} fontWeight={800} fontFamily="JetBrains Mono, monospace">
          TCS34725 ({String(instance.props.targetColor)})
        </text>
      </g>
    );
  },
};
