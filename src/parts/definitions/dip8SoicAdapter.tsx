import { PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'p1', name: 'Pin 1', shortLabel: '1', type: 'passive' },
    { id: 'p2', name: 'Pin 2', shortLabel: '2', type: 'passive' },
    { id: 'p3', name: 'Pin 3', shortLabel: '3', type: 'passive' },
    { id: 'p4', name: 'Pin 4', shortLabel: '4', type: 'passive' },
  ] as SimplePinSpec[],
  [
    { id: 'p5', name: 'Pin 5', shortLabel: '5', type: 'passive' },
    { id: 'p6', name: 'Pin 6', shortLabel: '6', type: 'passive' },
    { id: 'p7', name: 'Pin 7', shortLabel: '7', type: 'passive' },
    { id: 'p8', name: 'Pin 8', shortLabel: '8', type: 'passive' },
  ] as SimplePinSpec[],
  84,
  18,
  16
);

export const dip8SoicAdapterPart: PartDefinition = {
  id: 'dip8-soic-adapter',
  name: 'SOIC-8 to DIP-8 Breakout Adapter',
  category: 'passive',
  subcategory: 'Lab & Prototyping',
  modelQuality: 'full',
  datasheetUrl: 'https://www.adafruit.com/product/1212',
  description: '1.27mm SOIC-8/SOP-8 SMD-to-breadboard DIP-8 breakout adapter carrier PCB (Pins 1..8).',
  pinoutNote: 'Datasheet Ref: Adafruit SMT Breakout PCB 8-Pin SOIC → 2.54mm DIP-8.',
  tags: ['adapter', 'soic-8', 'dip-8', 'smd', 'breakout', 'prototyping'],
  width: 84,
  height: 84,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'SOIC-8 to DIP-8 SMD Adapter PCB', partNumber: 'ADA-1212', valueLabel: '1.27mm → 2.54mm', category: 'Prototyping', approxCostUsd: 0.95 }),
  getElectricalElements: () => [],
  checkerRules: [],
  getLiveReading: () => ({ label: '8-Pin Carrier Ready' }),
  renderSvg: () => <GrittyDipIcBody width={84} height={84} title="SOIC-8" subtitle="DIP ADAPTER" accent="#22c55e" />,
};
