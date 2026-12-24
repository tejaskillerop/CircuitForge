import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

export interface Adxl345Props extends Record<string, unknown> {
  accelG: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: 'VCC (2.0V–3.6V)', shortLabel: 'VCC', type: 'power', maxV: 3.6, optional: false },
    { id: 'cs', name: 'CS (SPI Select / I2C High)', shortLabel: 'CS', type: 'digital' },
    { id: 'int1', name: 'INT1 Interrupt', shortLabel: 'INT1', type: 'output' },
    { id: 'int2', name: 'INT2 Interrupt', shortLabel: 'INT2', type: 'output' },
    { id: 'sdo', name: 'SDO / ALT Addr', shortLabel: 'SDO', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C/SDI)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL (I2C/SCLK)', shortLabel: 'SCL', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 16, pitch: 17 }
);

export const adxl345Part: PartDefinition<Adxl345Props> = {
  id: 'adxl345',
  name: 'ADXL345 3-Axis Accel',
  category: 'input',
  description: '3.3V ±16g 3-axis digital MEMS accelerometer (I2C/SPI) with tap & free-fall detection.',
  pinoutNote: 'GY-291 ADXL345 8-pin module: GND, VCC (3.3V), CS, INT1, INT2, SDO, SDA, SCL. Simplified model.',
  tags: ['adxl345', 'accelerometer', '3-axis', 'g-force', 'i2c', 'spi', 'sensor'],
  width: 152,
  height: 92,
  defaultProps: { accelG: 1.0 },
  propertySchema: [{ key: 'accelG', label: 'Z-Axis Accel (g)', type: 'number', unit: 'g', min: -16, max: 16, step: 0.5 }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'ADXL345 3-Axis Accelerometer Module (GY-291)',
    partNumber: 'GY-291-ADXL345',
    valueLabel: '±16g I2C/SPI 3.3V',
    category: 'Sensors',
    approxCostUsd: 2.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `adxl_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 15000, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: (_r, props) => ({ label: `${(props.accelG ?? 1.0).toFixed(1)} g (I2C)`, status: 'normal' }),
  renderSvg: ({ instance, isRunning }) => (
    <GrittyBoardBody width={152} height={92} title="ADXL345" subtitle={`${String(instance.props.accelG ?? 1)}g 3-AXIS`} accent="#38bdf8" bodyFill="#172542" hasUsb={false} isRunning={isRunning} />
  ),
};
