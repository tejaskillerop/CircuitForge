import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'do', name: 'DO Vibration Alert Out', shortLabel: 'DO', type: 'digital', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 78, startOffset: 24, pitch: 22 }
);

export const sw420VibrationPart: PartDefinition<{ vibrating: boolean }> = {
  id: 'sw420-vibration',
  name: 'SW-420 Vibration Sensor',
  category: 'input',
  subcategory: 'Force, Bio & Current',
  modelQuality: 'full',
  datasheetUrl: 'https://wiki.sunfounder.cc/index.php?title=Vibration_Sensor_Module',
  description: 'LM393-buffered SW-420 shock & tremor sensor module driving digital DO HIGH during vibration.',
  pinoutNote: 'Datasheet Ref: SW-420 (VCC, GND, DO). Solves comparator logic state directly on DO.',
  tags: ['sw-420', 'vibration', 'shock', 'earthquake', 'tilt', 'sensor'],
  width: 98,
  height: 78,
  defaultProps: { vibrating: true },
  propertySchema: [{ key: 'vibrating', label: 'Vibration Active', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({ partName: 'SW-420 LM393 Vibration Sensor Module', partNumber: 'SW-420', valueLabel: '3.3–5V • DO Out', category: 'Sensors', approxCostUsd: 1.2 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `sw420_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1200, pinAId: 'vcc', pinBId: 'gnd' },
    { kind: 'voltage_source', id: `sw420_do_${instance.instanceId}`, posNode: pinNetMap.do, negNode: pinNetMap.gnd, voltage: instance.props.vibrating ? 3.3 : 0.05, seriesResistance: 45, posPinId: 'do' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'SW-420 Vibration', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 5.5 })],
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={98} height={78} title="SW-420" subtitle={instance.props.vibrating ? 'SHAKE!' : 'CALM'} pcbColor="#1d4ed8" chipShape="coil" isRunning={isRunning && Boolean(instance.props.vibrating)} />,
};
