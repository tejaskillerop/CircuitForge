import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'pin1', name: 'Pin 1 Flex Element Lead A', shortLabel: '1', type: 'passive', optional: false },
    { id: 'pin2', name: 'Pin 2 Flex Element Lead B', shortLabel: '2', type: 'passive', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 70, startOffset: 28, pitch: 30 }
);

export const flexSensorPart: PartDefinition<{ bendDeg: number }> = {
  id: 'flex-sensor',
  name: '2.2" Resistive Flex Bend Sensor (25kΩ–110kΩ)',
  category: 'input',
  subcategory: 'Force, Bio & Current',
  modelQuality: 'full',
  datasheetUrl: 'https://cdn.sparkfun.com/datasheets/Sensors/ForceFlex/FLEX%20SENSOR%20DATA%20SHEET%202014.pdf',
  description: 'Variable resistance bend strip (25kΩ flat at 0° to 110kΩ bent at 90°), solved directly in MNA.',
  pinoutNote: 'Datasheet Ref: Spectra Symbol 2.2" Flex (non-polarized 2-pin resistor: 25kΩ–110kΩ).',
  tags: ['flex', 'bend', 'glove', 'robotics', 'variable-resistor', 'wearable'],
  width: 90,
  height: 70,
  defaultProps: { bendDeg: 0 },
  propertySchema: [{ key: 'bendDeg', label: 'Bend Angle (0°–90°)', type: 'number', min: 0, max: 90, step: 5 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Spectra Symbol 2.2" Flex Sensor', partNumber: 'SEN-10264', valueLabel: '25kΩ–110kΩ', category: 'Sensors', approxCostUsd: 12.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.pin1 || !pinNetMap.pin2) return [];
    const deg = Math.max(0, Math.min(90, Number(instance.props.bendDeg ?? 0)));
    const r = Math.round(25000 + (deg / 90) * 85000);
    return [{ kind: 'resistor', id: `flex_${instance.instanceId}`, nodeA: pinNetMap.pin1, nodeB: pinNetMap.pin2, resistance: r, pinAId: 'pin1', pinBId: 'pin2' }];
  },
  checkerRules: [],
  getLiveReading: (_r, props) => {
    const deg = Math.max(0, Math.min(90, Number(props.bendDeg ?? 0)));
    const rK = ((25000 + (deg / 90) * 85000) / 1000).toFixed(1);
    return { label: `${deg}° • ${rK}kΩ` };
  },
  renderSvg: ({ instance }) => (
    <IllustratedDiscreteBody shape="axial" label="FLEX" subLabel={`${instance.props.bendDeg ?? 0}°`} bodyColor="#b45309" width={90} height={70} />
  ),
};
