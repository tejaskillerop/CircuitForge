import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.0V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'trig', name: 'TRIG (RX Pulse In)', shortLabel: 'TRG', type: 'digital' },
    { id: 'echo', name: 'ECHO (TX Pulse Out)', shortLabel: 'ECH', type: 'output' },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 94, startOffset: 24, pitch: 22 }
);

export const ultrasonicJsnSr04tPart: PartDefinition<{ distanceCm: number }> = {
  id: 'ultrasonic-jsn-sr04t',
  name: 'JSN-SR04T Waterproof Sonar',
  category: 'input',
  subcategory: 'Motion, Mag & Distance',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.jahankitshop.com/getattach.aspx?id=4635',
  description: 'IP66 waterproof automotive ultrasonic transducer module (`25–450 cm` water tank / reversing sonar).',
  pinoutNote: 'Datasheet Ref: JSN-SR04T V3.0 (VCC, TRIG, ECHO, GND). Blind zone < 25 cm. Simplified distance slider.',
  tags: ['jsn-sr04t', 'ultrasonic', 'waterproof', 'sonar', 'distance'],
  width: 124,
  height: 94,
  defaultProps: { distanceCm: 120 },
  propertySchema: [{ key: 'distanceCm', label: 'Target Distance (cm)', type: 'number', min: 25, max: 450 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'JSN-SR04T Waterproof Ultrasonic Sensor', partNumber: 'JSN-SR04T', valueLabel: '5V • 25–450cm IP66', category: 'Sensors', approxCostUsd: 8.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, analogPin: 'echo', ratio: Number(instance.props.distanceCm ?? 120) / 450, vRef: 4.8, loadOhms: 300 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'JSN-SR04T Sonar', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vcc ?? 0) > 2.8 ? `${props.distanceCm} cm IP66` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={124} height={94} title="JSN-SR04T" subtitle={`${instance.props.distanceCm} cm IP66`} pcbColor="#0f766e" chipShape="can" isRunning={isRunning} />,
};
