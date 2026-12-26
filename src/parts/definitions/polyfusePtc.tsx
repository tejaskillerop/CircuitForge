import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'pin_a', name: 'Lead A', shortLabel: 'A', type: 'passive', optional: false },
    { id: 'pin_b', name: 'Lead B', shortLabel: 'B', type: 'passive', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 70, startOffset: 24, pitch: 28 }
);

export const polyfusePtcPart: PartDefinition<{ holdAmps: number }> = {
  id: 'polyfuse-ptc',
  name: 'PTC Resettable Polyfuse (RXEF050)',
  category: 'passive',
  subcategory: 'Protection & Fuses',
  modelQuality: 'full',
  datasheetUrl: 'https://www.littelfuse.com/~/media/electronics/datasheets/resettable_ptcs/littelfuse_ptc_rxef_datasheet.pdf.pdf',
  description: 'Polymer positive-temperature-coefficient self-resetting fuse (0.7Ω cold, trips above 2× hold current).',
  pinoutNote: 'Datasheet Ref: Littelfuse RXEF Series non-polarized 2-pin PTC.',
  tags: ['polyfuse', 'ptc', 'fuse', 'resettable', 'protection', 'overcurrent'],
  width: 78,
  height: 70,
  defaultProps: { holdAmps: 0.5 },
  propertySchema: [{ key: 'holdAmps', label: 'Hold Current (A)', type: 'number', min: 0.1, max: 3, step: 0.1 }],
  pins: PINS,
  bomSpec: (p) => ({ partName: 'Resettable PTC Polyfuse RXEF', partNumber: 'RXEF050', valueLabel: `${p.holdAmps ?? 0.5}A Hold • 72V`, category: 'Protection', approxCostUsd: 0.35 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.pin_a || !pinNetMap.pin_b) return [];
    return [{ kind: 'resistor', id: `ptc_${instance.instanceId}`, nodeA: pinNetMap.pin_a, nodeB: pinNetMap.pin_b, resistance: 0.7, pinAId: 'pin_a', pinBId: 'pin_b' }];
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const i = Math.abs(runtime.pinCurrents.pin_a ?? 0);
      const limit = Number(instance.props.holdAmps ?? 0.5) * 1.8;
      if (i > limit) {
        return [{
          id: `ptc_trip_${instance.instanceId}`,
          severity: 'warning',
          title: `Polyfuse Tripped (${i.toFixed(2)}A > ${limit.toFixed(2)}A)`,
          message: `Current ${i.toFixed(2)}A exceeds the PTC trip rating — fuse is protecting downstream parts!`,
          fixHint: 'Check for overcurrent or shorts downstream.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'pin_a' }],
          wireIds: [],
        }];
      }
      return [];
    },
  ],
  getLiveReading: (runtime, props) => {
    const i = Math.abs(runtime.pinCurrents.pin_a ?? 0);
    const tripped = i > Number(props.holdAmps ?? 0.5) * 1.8;
    return { label: tripped ? `TRIPPED (${i.toFixed(2)}A)` : `${(i * 1000).toFixed(0)}mA OK`, status: tripped ? 'warning' : 'normal' };
  },
  renderSvg: ({ instance }) => <IllustratedDiscreteBody shape="disc" label="PTC" subLabel={`${instance.props.holdAmps ?? 0.5}A`} bodyColor="#d97706" width={78} height={70} />,
};
