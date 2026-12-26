import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (+5V–18V)', shortLabel: 'VCC', type: 'power', maxV: 18, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'out', name: 'OUT Hall Flow Pulse', shortLabel: 'PUL', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 30, pitch: 26 }
);

export const waterFlowYfs201Part: PartDefinition<{ flowLpm: number }> = {
  id: 'water-flow-yfs201',
  name: 'YF-S201 Water Flow Sensor',
  category: 'input',
  subcategory: 'Gas & Water',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.hobbytronics.co.uk/datasheets/sensors/YF-S201.pdf',
  description: 'G1/2" turbine Hall-effect water flowmeter (`1–30 L/min`, pulse frequency ≈ 7.5 × L/min).',
  pinoutNote: 'Datasheet Ref: YF-S201 (Red VCC 5–18V, Black GND, Yellow OUT open-collector pulse). Flow rate slider included.',
  tags: ['yf-s201', 'water flow', 'turbine', 'hall', 'pipe', 'plumbing'],
  width: 124,
  height: 90,
  defaultProps: { flowLpm: 6.5 },
  propertySchema: [{ key: 'flowLpm', label: 'Flow Rate (L/min)', type: 'number', min: 0, max: 30, step: 0.5 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'YF-S201 G1/2" Hall Water Flow Sensor', partNumber: 'YF-S201', valueLabel: '5–18V • 1–30 L/min', category: 'Sensors', approxCostUsd: 6.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, analogPin: 'out', ratio: Number(instance.props.flowLpm ?? 6.5) / 30, vRef: 4.8, loadOhms: 420 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'YF-S201 Flow', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 18 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vcc ?? 0) > 4.2 ? `${props.flowLpm} L/m (${Math.round(Number(props.flowLpm) * 7.5)}Hz)` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={124} height={90} title="YF-S201" subtitle={`${instance.props.flowLpm} L/min`} pcbColor="#1e293b" chipShape="coil" isRunning={isRunning} />,
};
