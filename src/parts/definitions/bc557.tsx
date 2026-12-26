import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'collector', name: 'Collector (C, Pin 1)', shortLabel: 'C', type: 'passive', optional: false },
    { id: 'base', name: 'Base (B, Pin 2)', shortLabel: 'B', type: 'passive', optional: false },
    { id: 'emitter', name: 'Emitter (E, Pin 3)', shortLabel: 'E', type: 'passive', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 70, startOffset: 20, pitch: 20 }
);

export const bc557Part: PartDefinition = {
  id: 'bc557',
  name: 'BC557 PNP Transistor (TO-92)',
  category: 'ic',
  subcategory: 'Transistors & FETs',
  modelQuality: 'full',
  datasheetUrl: 'https://www.onsemi.com/pdf/datasheet/bc556-d.pdf',
  description: 'General-purpose -45V -100mA PNP bipolar junction transistor (European C-B-E pinout, TO-92).',
  pinoutNote: 'Datasheet Ref: ON Semi BC557 TO-92 flat view (Pin 1 C, Pin 2 B, Pin 3 E).',
  tags: ['bc557', 'pnp', 'bjt', 'transistor', 'high-side', 'to-92'],
  width: 80,
  height: 70,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'BC557B General-Purpose PNP Transistor', partNumber: 'BC557BTA', valueLabel: '-45V -100mA TO-92', category: 'Semiconductors', approxCostUsd: 0.15 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.emitter && pinNetMap.base) out.push({ kind: 'diode', id: `bc557_eb_${instance.instanceId}`, anodeNode: pinNetMap.emitter, cathodeNode: pinNetMap.base, forwardVoltage: 0.65, onResistance: 22, anodePinId: 'emitter', cathodePinId: 'base' });
    if (pinNetMap.emitter && pinNetMap.collector) out.push({ kind: 'resistor', id: `bc557_ec_${instance.instanceId}`, nodeA: pinNetMap.emitter, nodeB: pinNetMap.collector, resistance: 120, pinAId: 'emitter', pinBId: 'collector' });
    return out;
  },
  checkerRules: [],
  getLiveReading: (runtime) => ({ label: `Ie ${(Math.abs(runtime.pinCurrents.emitter ?? 0) * 1000).toFixed(1)}mA` }),
  renderSvg: () => <IllustratedDiscreteBody shape="to92" label="BC557" subLabel="PNP CBE" width={80} height={70} />,
};
