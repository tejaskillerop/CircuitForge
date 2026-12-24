import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const PINS = buildSingleRowPins(
  [
    { id: 'vdd', name: 'VDD (2.0V–5.5V)', shortLabel: 'VDD', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C Clock)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C Data)', shortLabel: 'SDA', type: 'digital' },
    { id: 'addr', name: 'ADDR (I2C Address)', shortLabel: 'ADDR', type: 'digital' },
    { id: 'alrt', name: 'ALRT Comparator Out', shortLabel: 'ALRT', type: 'output' },
    { id: 'a0', name: 'A0 Analog In 0', shortLabel: 'A0', type: 'analog' },
    { id: 'a1', name: 'A1 Analog In 1', shortLabel: 'A1', type: 'analog' },
    { id: 'a2', name: 'A2 Analog In 2', shortLabel: 'A2', type: 'analog' },
    { id: 'a3', name: 'A3 Analog In 3', shortLabel: 'A3', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 16, pitch: 15 }
);

export const ads1115Part: PartDefinition = {
  id: 'ads1115',
  name: 'ADS1115 16-Bit I2C ADC',
  category: 'ic',
  description: '4-channel 16-bit ultra-precision I2C ADC breakout with programmable gain amplifier.',
  pinoutNote: '10-pin ADS1115 breakout: VDD, GND, SCL, SDA, ADDR, ALRT, A0, A1, A2, A3. Simplified model.',
  tags: ['ads1115', 'adc', '16-bit', 'i2c', 'precision'],
  width: 170,
  height: 88,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'ADS1115 16-Bit 4-Ch I2C ADC Module',
    partNumber: 'ADS1115-MOD',
    valueLabel: '16-Bit I2C 860SPS',
    category: 'ICs & Logic',
    approxCostUsd: 3.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ads_${instance.instanceId}`, nodeA: pinNetMap.vdd, nodeB: pinNetMap.gnd, resistance: 25000, pinAId: 'vdd', pinBId: 'gnd' },
  ],
  getLiveReading: (runtime) => ({ label: `A0 ${(runtime.pinVoltages.a0 ?? 0).toFixed(3)}V (16b)`, status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={170} height={88} title="ADS1115" subtitle="16-BIT I2C ADC" accent="#38bdf8" bodyFill="#172542" hasUsb={false} isRunning={isRunning} />
  ),
};
