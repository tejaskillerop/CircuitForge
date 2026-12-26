import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'emitter', name: 'Emitter (E, Pin 1)', shortLabel: 'E', type: 'passive', optional: false },
    { id: 'base', name: 'Base (B, Pin 2)', shortLabel: 'B', type: 'passive', optional: false },
    { id: 'collector', name: 'Collector (C, Pin 3)', shortLabel: 'C', type: 'passive', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 70, startOffset: 20, pitch: 20 }
);

export const transistor2n2222Part: PartDefinition = {
  id: 'transistor-2n2222',
  name: '2N2222A NPN Transistor (600mA)',
  category: 'ic',
  subcategory: 'Transistors & FETs',
  modelQuality: 'full',
  datasheetUrl: 'https://www.onsemi.com/pdf/datasheet/pn2222-d.pdf',
  description: 'High-current 40V 600mA NPN switching transistor (PN2222A E-B-C pinout) solved via true MNA BJT model.',
  pinoutNote: 'Datasheet Ref: PN2222A / 2N2222A plastic TO-92 flat view (Pin 1 E, Pin 2 B, Pin 3 C).',
  tags: ['2n2222', 'pn2222', 'npn', 'transistor', '600ma', 'bjt', 'relay-driver'],
  width: 80,
  height: 70,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'PN2222A / 2N2222A NPN BJT', partNumber: 'PN2222ABU', valueLabel: '40V 600mA TO-92', category: 'Semiconductors', approxCostUsd: 0.18 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.base || !pinNetMap.collector || !pinNetMap.emitter) return [];
    return [{ kind: 'npn_transistor', id: `2n2222_${instance.instanceId}`, baseNode: pinNetMap.base, collectorNode: pinNetMap.collector, emitterNode: pinNetMap.emitter, beta: 150, vbeOn: 0.7 }];
  },
  checkerRules: [],
  getLiveReading: (runtime) => ({ label: `Ic ${(Math.abs(runtime.pinCurrents.collector ?? 0) * 1000).toFixed(1)}mA` }),
  renderSvg: () => <IllustratedDiscreteBody shape="to92" label="2N2222A" subLabel="NPN 600mA" width={80} height={70} />,
};
