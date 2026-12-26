import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC + Supply (3.3V–5.5V)', shortLabel: '+', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND - Ground', shortLabel: '-', type: 'ground', optional: false },
    { id: 'a_out', name: 'A Analog Output (0–2.3V)', shortLabel: 'A', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 28, pitch: 24 }
);

export const tdsSensorPart: PartDefinition<{ tdsPpm: number }> = {
  id: 'tds-sensor',
  name: 'Analog TDS Water Quality Sensor',
  category: 'input',
  subcategory: 'Water & Environment',
  modelQuality: 'full',
  datasheetUrl: 'https://wiki.dfrobot.com/Gravity__Analog_TDS_Sensor___Meter_For_Arduino_SKU__SEN0244',
  description: 'Total Dissolved Solids (0–1000 ppm) AC-excited probe adapter with 0–2.3V analog output.',
  pinoutNote: 'Datasheet Ref: DFRobot SEN0244 (VCC+, GND-, A_OUT).',
  tags: ['tds', 'water', 'ppm', 'quality', 'conductivity', 'hydroponics'],
  width: 108,
  height: 88,
  defaultProps: { tdsPpm: 250 },
  propertySchema: [{ key: 'tdsPpm', label: 'Dissolved Solids (ppm)', type: 'number', min: 0, max: 1000, step: 10 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Gravity Analog TDS Meter V1.0', partNumber: 'SEN0244', valueLabel: '0–1000 ppm • 0–2.3V', category: 'Sensors', approxCostUsd: 11.8 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const ppm = Number(instance.props.tdsPpm ?? 250);
    return buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, analogPin: 'a_out', ratio: ppm / 1000, vRef: 2.3, loadOhms: 820 });
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'TDS Sensor', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.3, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: `${props.tdsPpm ?? 250} ppm • ${(runtime.pinVoltages.a_out ?? 0).toFixed(2)}V` }),
  renderSvg: ({ isRunning, instance }) => (
    <IllustratedModuleBody width={108} height={88} title="TDS H2O" subtitle={`${instance.props.tdsPpm ?? 250} ppm`} pcbColor="#1f2937" chipLabel="PROBE" chipShape="metal-probe" isRunning={isRunning} />
  ),
};
