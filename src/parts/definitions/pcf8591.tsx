import { MnaElement, PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'ain0', name: 'AIN0 Analog Input 0 (Pin 1)', shortLabel: 'IN0', type: 'analog' },
    { id: 'ain1', name: 'AIN1 Analog Input 1 (Pin 2)', shortLabel: 'IN1', type: 'analog' },
    { id: 'ain2', name: 'AIN2 Analog Input 2 (Pin 3)', shortLabel: 'IN2', type: 'analog' },
    { id: 'ain3', name: 'AIN3 Analog Input 3 (Pin 4)', shortLabel: 'IN3', type: 'analog' },
    { id: 'a0', name: 'A0 I2C Address Bit 0 (Pin 5)', shortLabel: 'A0', type: 'digital' },
    { id: 'a1', name: 'A1 I2C Address Bit 1 (Pin 6)', shortLabel: 'A1', type: 'digital' },
    { id: 'a2', name: 'A2 I2C Address Bit 2 (Pin 7)', shortLabel: 'A2', type: 'digital' },
    { id: 'vss', name: 'VSS Digital Ground (Pin 8)', shortLabel: 'VSS', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'aout', name: 'AOUT 8-Bit DAC Output (Pin 9)', shortLabel: 'DAC', type: 'output' },
    { id: 'vref', name: 'VREF Reference Voltage (Pin 10)', shortLabel: 'REF', type: 'power' },
    { id: 'agnd', name: 'AGND Analog Ground (Pin 11)', shortLabel: 'AGD', type: 'ground' },
    { id: 'osc', name: 'OSC Internal/Ext Clock (Pin 12)', shortLabel: 'OSC', type: 'digital' },
    { id: 'ext', name: 'EXT External Clock Enable (Pin 13)', shortLabel: 'EXT', type: 'digital' },
    { id: 'sda', name: 'SDA I2C Data (Pin 14)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL I2C Clock (Pin 15)', shortLabel: 'SCL', type: 'digital' },
    { id: 'vdd', name: 'VDD Supply 2.5V–6.0V (Pin 16)', shortLabel: 'VDD', type: 'power', maxV: 6, optional: false },
  ] as SimplePinSpec[],
  90,
  18,
  16
);

export const pcf8591Part: PartDefinition<{ dacVolts: number }> = {
  id: 'pcf8591',
  name: 'PCF8591 8-Bit I2C ADC + DAC IC',
  category: 'ic',
  subcategory: 'ADC & DAC',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.nxp.com/docs/en/data-sheet/PCF8591.pdf',
  description: 'NXP 4-channel 8-bit I2C ADC + 1-channel 8-bit DAC combo IC (DIP-16, simplified).',
  pinoutNote: 'Datasheet Ref: NXP PCF8591 DIP-16 pins 1..16.',
  tags: ['pcf8591', 'adc', 'dac', 'i2c', '8-bit', 'nxp'],
  width: 90,
  height: 148,
  defaultProps: { dacVolts: 2.5 },
  propertySchema: [{ key: 'dacVolts', label: 'DAC Output (V)', type: 'number', min: 0, max: 5, step: 0.1 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'PCF8591P 8-Bit I2C ADC/DAC', partNumber: 'PCF8591P', valueLabel: '2.5–6V • DIP-16', category: 'ICs & Logic', approxCostUsd: 1.65 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [
      { kind: 'resistor', id: `pcf8591_q_${instance.instanceId}`, nodeA: pinNetMap.vdd, nodeB: pinNetMap.vss, resistance: 2600, pinAId: 'vdd', pinBId: 'vss' },
    ];
    if (pinNetMap.aout && pinNetMap.vss) {
      out.push({
        kind: 'voltage_source',
        id: `pcf8591_dac_${instance.instanceId}`,
        posNode: pinNetMap.aout,
        negNode: pinNetMap.vss,
        voltage: Math.max(0, Math.min(5, Number(instance.props.dacVolts ?? 2.5))),
        seriesResistance: 180,
        posPinId: 'aout',
      });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'PCF8591', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vdd', gndPin: 'vss', minV: 2.5, maxV: 6 })],
  getLiveReading: (runtime, props) => ({ label: `AIN0 ${(runtime.pinVoltages.ain0 ?? 0).toFixed(2)}V • DAC ${Number(props.dacVolts ?? 2.5).toFixed(1)}V` }),
  renderSvg: () => <GrittyDipIcBody width={90} height={148} title="PCF8591" subtitle="ADC + DAC" accent="#38bdf8" />,
};
