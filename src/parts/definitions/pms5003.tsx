import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (+5V Fan & Laser Power)', shortLabel: '5V', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'set', name: 'SET (Sleep Low / Normal High 3V3)', shortLabel: 'SET', type: 'digital', maxV: 3.6 },
    { id: 'rxd', name: 'RXD (UART In 3.3V)', shortLabel: 'RXD', type: 'digital', maxV: 3.6 },
    { id: 'txd', name: 'TXD (UART Out 3.3V)', shortLabel: 'TXD', type: 'output', maxV: 3.6 },
    { id: 'reset', name: 'RESET (Active Low 3.3V)', shortLabel: 'RST', type: 'digital', maxV: 3.6 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 102, startOffset: 24, pitch: 20 }
);

export const pms5003Part: PartDefinition<{ pm25UgM3: number }> = {
  id: 'pms5003',
  name: 'PMS5003 Laser Dust Sensor',
  category: 'input',
  subcategory: 'Gas & Water',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.aqmd.gov/docs/default-source/aq-spec/resources-page/plantower-pms5003-manual_v2-3.pdf',
  description: 'Plantower PM1.0 / PM2.5 / PM10 laser particulate counter (5V fan power, 3.3V UART).',
  pinoutNote: 'Datasheet Ref: Plantower PMS5003 (VCC 5V, GND, SET, RXD, TXD, RESET). Data pins are 3.3V logic!',
  tags: ['pms5003', 'dust', 'pm2.5', 'laser', 'air quality', 'uart'],
  width: 148,
  height: 102,
  defaultProps: { pm25UgM3: 18 },
  propertySchema: [{ key: 'pm25UgM3', label: 'PM2.5 (µg/m³)', type: 'number', min: 0, max: 500 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Plantower PMS5003 Laser PM2.5 Dust Sensor', partNumber: 'PMS5003', valueLabel: '5V Fan • 3.3V UART', category: 'Sensors', approxCostUsd: 24.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, ratio: Number(instance.props.pm25UgM3 ?? 18) / 500, loadOhms: 52 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'PMS5003 Dust', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vcc ?? 0) > 4.2 ? `PM2.5 ${props.pm25UgM3}µg` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={148} height={102} title="PMS5003" subtitle={`PM2.5: ${instance.props.pm25UgM3}`} pcbColor="#475569" chipShape="lens" isRunning={isRunning} />,
};
