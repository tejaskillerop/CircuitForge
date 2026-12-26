import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'base', name: 'Base (B, Pin 1)', shortLabel: 'B', type: 'passive', optional: false },
    { id: 'collector', name: 'Collector (C, Pin 2 / Tab)', shortLabel: 'C', type: 'passive', optional: false },
    { id: 'emitter', name: 'Emitter (E, Pin 3)', shortLabel: 'E', type: 'passive', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 76, startOffset: 24, pitch: 22 }
);

export const tip122Part: PartDefinition = {
  id: 'tip122',
  name: 'TIP122 100V 5A NPN Darlington Transistor',
  category: 'ic',
  subcategory: 'Transistors & FETs',
  modelQuality: 'full',
  datasheetUrl: 'https://www.st.com/resource/en/datasheet/tip120.pdf',
  description: 'High-voltage 100V 5A NPN Darlington power transistor for solenoids, DC motors & lamps (TO-220).',
  pinoutNote: 'Datasheet Ref: ST TIP122 TO-220 front view (Pin 1 Base, Pin 2 Collector, Pin 3 Emitter).',
  tags: ['tip122', 'darlington', 'npn', 'transistor', '100v', '5a', 'to-220'],
  width: 92,
  height: 76,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'TIP122 100V 5A NPN Darlington BJT', partNumber: 'TIP122G', valueLabel: '100V 5A hFE=1000', category: 'Semiconductors', approxCostUsd: 0.75 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.base || !pinNetMap.collector || !pinNetMap.emitter) return [];
    return [{ kind: 'npn_transistor', id: `tip122_${instance.instanceId}`, baseNode: pinNetMap.base, collectorNode: pinNetMap.collector, emitterNode: pinNetMap.emitter, beta: 1000, vbeOn: 1.4 }];
  },
  checkerRules: [],
  getLiveReading: (runtime) => ({ label: `Ic ${(Math.abs(runtime.pinCurrents.collector ?? 0) * 1000).toFixed(1)}mA` }),
  renderSvg: () => <IllustratedDiscreteBody shape="to220" label="TIP122" subLabel="100V 5A" width={92} height={76} />,
};
