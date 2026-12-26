import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vdd', name: 'VDD Supply (2.0V–5.5V)', shortLabel: 'VDD', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL I2C Clock', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA I2C Data', shortLabel: 'SDA', type: 'digital' },
    { id: 'addr', name: 'ADDR I2C Address Select', shortLabel: 'ADR', type: 'digital' },
    { id: 'alrt', name: 'ALRT Comparator Alert', shortLabel: 'ALT', type: 'output' },
    { id: 'a0', name: 'A0 Analog Ch 0', shortLabel: 'A0', type: 'analog' },
    { id: 'a1', name: 'A1 Analog Ch 1', shortLabel: 'A1', type: 'analog' },
    { id: 'a2', name: 'A2 Analog Ch 2', shortLabel: 'A2', type: 'analog' },
    { id: 'a3', name: 'A3 Analog Ch 3', shortLabel: 'A3', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 16, pitch: 14 }
);

export const ads1015Part: PartDefinition = {
  id: 'ads1015',
  name: 'ADS1015 12-Bit 4-Ch I2C ADC',
  category: 'ic',
  subcategory: 'ADC & DAC',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/ads1015.pdf',
  description: 'TI 12-bit 3.3kSPS 4-channel I2C ADC breakout with PGA (simplified I2C telemetry).',
  pinoutNote: 'Datasheet Ref: Adafruit ADS1015 10-pin header (VDD, GND, SCL, SDA, ADDR, ALRT, A0..A3).',
  tags: ['ads1015', 'adc', '12-bit', 'i2c', 'analog', 'ti'],
  width: 158,
  height: 88,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'TI ADS1015 12-Bit I2C ADC Module', partNumber: 'MOD-ADS1015', valueLabel: '12-Bit • 4-Ch I2C', category: 'ICs & Logic', approxCostUsd: 4.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ads1015_q_${instance.instanceId}`, nodeA: pinNetMap.vdd, nodeB: pinNetMap.gnd, resistance: 3600, pinAId: 'vdd', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'ADS1015', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vdd', minV: 2.0, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: `A0 ${(runtime.pinVoltages.a0 ?? 0).toFixed(2)}V • A1 ${(runtime.pinVoltages.a1 ?? 0).toFixed(2)}V` }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={158} height={88} title="ADS1015" subtitle="12-Bit 3.3kSPS" pcbColor="#1d4ed8" chipLabel="ADS1015" isRunning={isRunning} />
  ),
};
