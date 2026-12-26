import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: 'VCC (3.0V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'sck', name: 'SCK (SPI Clock)', shortLabel: 'SCK', type: 'digital' },
    { id: 'cs', name: 'CS (Chip Select)', shortLabel: 'CS', type: 'digital' },
    { id: 'so', name: 'SO (Serial Data MISO)', shortLabel: 'SO', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 20, pitch: 22 }
);

export const max6675Part: PartDefinition<{ tempC: number }> = {
  id: 'max6675',
  name: 'MAX6675 K-Thermocouple Amp',
  category: 'input',
  subcategory: 'Temp & Weather',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.analog.com/media/en/technical-documentation/data-sheets/MAX6675.pdf',
  description: 'Cold-junction-compensated K-type thermocouple SPI converter (`0°C–1024°C`).',
  pinoutNote: 'Datasheet Ref: Maxim MAX6675 (5 pins: GND, VCC, SCK, CS, SO). High-temperature environment slider.',
  tags: ['max6675', 'thermocouple', 'k-type', 'temperature', 'spi', 'kiln'],
  width: 128,
  height: 92,
  defaultProps: { tempC: 240 },
  propertySchema: [{ key: 'tempC', label: 'Probe Temperature (°C)', type: 'number', min: 0, max: 1000 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'MAX6675 K-Type Thermocouple SPI Module', partNumber: 'MAX6675-MOD', valueLabel: '0–1024°C • SPI', category: 'Sensors', approxCostUsd: 3.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, ratio: Number(instance.props.tempC ?? 240) / 1000, loadOhms: 600 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MAX6675', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vcc ?? 0) > 2.8 ? `${props.tempC}°C K-Type` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={128} height={92} title="MAX6675" subtitle={`${instance.props.tempC}°C K-TYPE`} pcbColor="#1e40af" hasScrewTerminal chipLabel="6675" isRunning={isRunning} />,
};
