import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (3.3V–5V LDO)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'do', name: 'DO (SPI MISO)', shortLabel: 'DO', type: 'output' },
    { id: 'cs', name: 'CS (Chip Select)', shortLabel: 'CS', type: 'digital' },
    { id: 'clk', name: 'CLK (SPI Clock)', shortLabel: 'CLK', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 20, pitch: 22 }
);

export const max31855Part: PartDefinition<{ tempC: number }> = {
  id: 'max31855',
  name: 'MAX31855 Thermocouple Amp',
  category: 'input',
  subcategory: 'Temp & Weather',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.analog.com/media/en/technical-documentation/data-sheets/MAX31855.pdf',
  description: '14-bit wide-range K-type thermocouple amplifier (`-200°C to +1350°C`) with fault detect.',
  pinoutNote: 'Datasheet Ref: Maxim MAX31855KASA+ (VIN, GND, DO, CS, CLK). Simplified temperature slider.',
  tags: ['max31855', 'thermocouple', 'temperature', '14-bit', 'spi'],
  width: 128,
  height: 92,
  defaultProps: { tempC: 350 },
  propertySchema: [{ key: 'tempC', label: 'Thermocouple Temp (°C)', type: 'number', min: -100, max: 1200 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'MAX31855 K-Type Thermocouple Amplifier', partNumber: 'ADA-269', valueLabel: '-200..+1350°C', category: 'Sensors', approxCostUsd: 14.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: (Number(instance.props.tempC ?? 350) + 100) / 1300, loadOhms: 580 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MAX31855', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 3.0, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 2.8 ? `${props.tempC}°C 14b` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={128} height={92} title="MAX31855" subtitle={`${instance.props.tempC}°C • 14b`} pcbColor="#0f766e" hasScrewTerminal chipLabel="31855" isRunning={isRunning} />,
};
