import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (3.3V–5V LDO)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: '3v3', name: '3.3V Regulated Out', shortLabel: '3V3', type: 'power', maxV: 3.6 },
    { id: 'clk', name: 'CLK (SPI SCK)', shortLabel: 'CLK', type: 'digital' },
    { id: 'sdo', name: 'SDO (SPI MISO)', shortLabel: 'SDO', type: 'output' },
    { id: 'sdi', name: 'SDI (SPI MOSI)', shortLabel: 'SDI', type: 'digital' },
    { id: 'cs', name: 'CS (Chip Select)', shortLabel: 'CS', type: 'digital' },
    { id: 'drdy', name: 'DRDY Data Ready', shortLabel: 'RDY', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 15, pitch: 15 }
);

export const max31865Part: PartDefinition<{ tempC: number }> = {
  id: 'max31865',
  name: 'MAX31865 PT100 RTD Converter',
  category: 'input',
  subcategory: 'Temp & Weather',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.analog.com/media/en/technical-documentation/data-sheets/MAX31865.pdf',
  description: 'Precision platinum RTD (PT100/PT1000) resistance-to-digital SPI module (2/3/4-wire probe).',
  pinoutNote: 'Datasheet Ref: Maxim MAX31865 (VIN, GND, 3V3, CLK, SDO, SDI, CS, DRDY). Simplified RTD temp slider.',
  tags: ['max31865', 'pt100', 'pt1000', 'rtd', 'temperature', 'spi'],
  width: 136,
  height: 96,
  defaultProps: { tempC: 85 },
  propertySchema: [{ key: 'tempC', label: 'RTD Temp (°C)', type: 'number', min: -200, max: 600 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'MAX31865 PT100 RTD-to-Digital Breakout', partNumber: 'ADA-3328', valueLabel: '3.3–5V • PT100 SPI', category: 'Sensors', approxCostUsd: 14.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: (Number(instance.props.tempC ?? 85) + 200) / 800, loadOhms: 480 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MAX31865 RTD', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 3.0, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 2.8 ? `${props.tempC}°C PT100` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={136} height={96} title="MAX31865" subtitle={`${instance.props.tempC}°C PT100`} pcbColor="#581c87" hasScrewTerminal chipLabel="31865" isRunning={isRunning} />,
};
