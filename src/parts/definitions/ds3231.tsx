import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const PINS = buildSingleRowPins(
  [
    { id: 'k32', name: '32K (32.768kHz Out)', shortLabel: '32K', type: 'output' },
    { id: 'sqw', name: 'SQW / INT!', shortLabel: 'SQW', type: 'output' },
    { id: 'scl', name: 'SCL (I2C Clock)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C Data)', shortLabel: 'SDA', type: 'digital' },
    { id: 'vcc', name: 'VCC (2.3V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 16, pitch: 20 }
);

export const ds3231Part: PartDefinition = {
  id: 'ds3231',
  name: 'DS3231 Precision RTC',
  category: 'ic',
  description: 'Temperature-compensated I2C Real-Time Clock module with CR2032 backup battery holder.',
  pinoutNote: 'ZS-042 DS3231 6-pin I2C header: 32K, SQW, SCL, SDA, VCC, GND. Simplified model.',
  tags: ['ds3231', 'rtc', 'clock', 'time', 'i2c', 'cr2032'],
  width: 132,
  height: 88,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'DS3231 Precision I2C RTC Module (ZS-042)',
    partNumber: 'DS3231-ZS042',
    valueLabel: '±2ppm I2C RTC',
    category: 'ICs & Logic',
    approxCostUsd: 2.0,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `rtc_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 30000, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: () => ({ label: 'I2C 0x68 RTC (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <g>
      <GrittyBoardBody width={132} height={88} title="DS3231" subtitle="I2C RTC" accent="#38bdf8" bodyFill="#172542" hasUsb={false} isRunning={isRunning} />
      <circle cx={96} cy={48} r={16} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
      <text x={96} y={51} textAnchor="middle" fill="#0f172a" fontSize={6} fontWeight={800}>2032</text>
    </g>
  ),
};
