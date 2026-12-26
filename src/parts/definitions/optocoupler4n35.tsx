import { MnaElement, PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'anode', name: 'Pin 1: IR LED Anode (+)', shortLabel: 'A', type: 'passive', optional: false, requiresSeriesResistor: true },
    { id: 'cathode', name: 'Pin 2: IR LED Cathode (-)', shortLabel: 'K', type: 'ground', optional: false },
    { id: 'nc', name: 'Pin 3: NC Not Connected', shortLabel: 'NC', type: 'passive', optional: true },
  ] as SimplePinSpec[],
  [
    { id: 'emitter', name: 'Pin 4: Phototransistor Emitter (E)', shortLabel: 'E', type: 'passive', optional: false },
    { id: 'collector', name: 'Pin 5: Phototransistor Collector (C)', shortLabel: 'C', type: 'passive', optional: false },
    { id: 'base', name: 'Pin 6: Phototransistor Base (B)', shortLabel: 'B', type: 'passive', optional: true },
  ] as SimplePinSpec[],
  84,
  20,
  18
);

export const optocoupler4n35Part: PartDefinition<{ ledActive: boolean }> = {
  id: 'optocoupler-4n35',
  name: '4N35 Phototransistor Optocoupler (DIP-6)',
  category: 'ic',
  subcategory: 'Drivers & Expanders',
  modelQuality: 'full',
  datasheetUrl: 'https://www.vishay.com/docs/81181/4n35.pdf',
  description: 'Vishay 5kVrms isolated IR LED + NPN phototransistor with accessible Base pin (DIP-6).',
  pinoutNote: 'Datasheet Ref: Vishay 4N35 DIP-6 (Anode, Cathode, NC left; Emitter, Collector, Base right).',
  tags: ['4n35', 'optocoupler', 'isolator', 'opto', 'dip6', 'vishay'],
  width: 84,
  height: 78,
  defaultProps: { ledActive: true },
  propertySchema: [{ key: 'ledActive', label: 'Photocoupled ON Override', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Vishay 4N35 General-Purpose Optocoupler', partNumber: '4N35', valueLabel: '5kVrms CTR 100% DIP-6', category: 'ICs & Logic', approxCostUsd: 0.45 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.anode && pinNetMap.cathode) out.push({ kind: 'diode', id: `4n35_led_${instance.instanceId}`, anodeNode: pinNetMap.anode, cathodeNode: pinNetMap.cathode, forwardVoltage: 1.25, onResistance: 18, anodePinId: 'anode', cathodePinId: 'cathode' });
    if (pinNetMap.collector && pinNetMap.emitter) out.push({ kind: 'resistor', id: `4n35_ce_${instance.instanceId}`, nodeA: pinNetMap.collector, nodeB: pinNetMap.emitter, resistance: instance.props.ledActive ? 38 : 1e7, pinAId: 'collector', pinBId: 'emitter' });
    return out;
  },
  checkerRules: [],
  getLiveReading: (runtime) => ({ label: `Iled ${(Math.max(0, runtime.pinCurrents.anode ?? 0) * 1000).toFixed(1)}mA` }),
  renderSvg: () => <GrittyDipIcBody width={84} height={78} title="4N35" subtitle="OPTO DIP6" />,
};
