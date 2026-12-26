import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'sig_a', name: 'Lead A Constantan Foil', shortLabel: 'A', type: 'passive', optional: false },
    { id: 'sig_b', name: 'Lead B Constantan Foil', shortLabel: 'B', type: 'passive', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 70, startOffset: 28, pitch: 28 }
);

export const strainGaugePart: PartDefinition<{ microstrain: number }> = {
  id: 'strain-gauge',
  name: 'BF350 350Ω Foil Strain Gauge',
  category: 'input',
  subcategory: 'Force, Bio & Current',
  modelQuality: 'full',
  datasheetUrl: 'https://www.omega.com/en-us/resources/strain-gages',
  description: '350Ω metallic constantan foil Wheatstone strain gauge (GF ≈ 2.1, solved in MNA).',
  pinoutNote: 'Datasheet Ref: BF350-3AA (350Ω + ΔR across SIG_A, SIG_B). Wire into Wheatstone bridge + HX711.',
  tags: ['strain-gauge', 'bf350', 'wheatstone', 'hx711', 'force', 'load-cell'],
  width: 88,
  height: 70,
  defaultProps: { microstrain: 500 },
  propertySchema: [{ key: 'microstrain', label: 'Mechanical Strain (µε)', type: 'number', min: 0, max: 3500, step: 100 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'BF350-3AA 350Ω Precision Strain Gauge', partNumber: 'BF350-3AA', valueLabel: '350Ω • GF 2.1', category: 'Sensors', approxCostUsd: 1.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.sig_a || !pinNetMap.sig_b) return [];
    const eps = Math.max(0, Number(instance.props.microstrain ?? 500));
    const r = Number((350 * (1 + 2.1 * eps * 1e-6)).toFixed(3));
    return [{ kind: 'resistor', id: `strain_${instance.instanceId}`, nodeA: pinNetMap.sig_a, nodeB: pinNetMap.sig_b, resistance: r, pinAId: 'sig_a', pinBId: 'sig_b' }];
  },
  checkerRules: [],
  getLiveReading: (_r, props) => ({ label: `${props.microstrain ?? 500} µε (350Ω)` }),
  renderSvg: ({ instance }) => (
    <IllustratedDiscreteBody shape="axial" label="BF350" subLabel={`${instance.props.microstrain ?? 500}µε`} bodyColor="#92400e" width={88} height={70} />
  ),
};
