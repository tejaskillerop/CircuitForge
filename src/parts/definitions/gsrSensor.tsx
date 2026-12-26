import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND Ground (Black)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: 'VCC Supply (3.3V–5V, Red)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'nc', name: 'NC Not Connected (White)', shortLabel: 'NC', type: 'passive', optional: true },
    { id: 'sig', name: 'SIG Analog Skin Conductance (Yellow)', shortLabel: 'SIG', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 24, pitch: 22 }
);

export const gsrSensorPart: PartDefinition<{ conductanceUs: number }> = {
  id: 'gsr-sensor',
  name: 'Grove GSR Galvanic Skin Sensor',
  category: 'input',
  subcategory: 'Force, Bio & Current',
  modelQuality: 'full',
  datasheetUrl: 'https://wiki.seeedstudio.com/Grove-GSR_Sensor/',
  description: 'Galvanic Skin Response (electrodermal activity) analog Wheatstone bridge sensor.',
  pinoutNote: 'Datasheet Ref: Seeed Grove GSR 4-pin header (GND, VCC, NC, SIG).',
  tags: ['gsr', 'galvanic', 'skin', 'bio', 'stress', 'grove', 'analog'],
  width: 114,
  height: 90,
  defaultProps: { conductanceUs: 12 },
  propertySchema: [{ key: 'conductanceUs', label: 'Skin Conductance (µS)', type: 'number', min: 0.5, max: 30, step: 0.5 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Seeed Grove GSR Skin Sensor', partNumber: '101020052', valueLabel: '3.3–5V Analog', category: 'Sensors', approxCostUsd: 9.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const cond = Number(instance.props.conductanceUs ?? 12);
    return buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, analogPin: 'sig', ratio: cond / 30, vRef: 3.3, loadOhms: 850 });
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'GSR Sensor', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: `${props.conductanceUs ?? 12} µS • ${(runtime.pinVoltages.sig ?? 0).toFixed(2)}V` }),
  renderSvg: ({ isRunning, instance }) => (
    <IllustratedModuleBody width={114} height={90} title="GSR BIO" subtitle={`${instance.props.conductanceUs ?? 12} µS`} pcbColor="#1d4ed8" chipLabel="LM324" isRunning={isRunning} />
  ),
};
