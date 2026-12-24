import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyDipIcBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: '1OUT', name: 'Pin 1: Output A', shortLabel: '1OUT', type: 'output' },
  { id: '1IN_NEG', name: 'Pin 2: Inverting In A (-)', shortLabel: '1IN-', type: 'analog' },
  { id: '1IN_POS', name: 'Pin 3: Non-Inverting In A (+)', shortLabel: '1IN+', type: 'analog' },
  { id: 'VCC_NEG', name: 'Pin 4: VCC- / GND', shortLabel: 'V-', type: 'ground', optional: false },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VCC_POS', name: 'Pin 8: VCC+ (+5V to ±18V)', shortLabel: 'V+', type: 'power', maxV: 36, optional: false },
  { id: '2OUT', name: 'Pin 7: Output B', shortLabel: '2OUT', type: 'output' },
  { id: '2IN_NEG', name: 'Pin 6: Inverting In B (-)', shortLabel: '2IN-', type: 'analog' },
  { id: '2IN_POS', name: 'Pin 5: Non-Inverting In B (+)', shortLabel: '2IN+', type: 'analog' },
];

const WIDTH = 104;
const HEIGHT = 108;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 26, 20, 36, 20);

export const tl072Part: PartDefinition = {
  id: 'tl072',
  name: 'TL072 Dual JFET Op-Amp',
  category: 'ic',
  description: 'Low-noise JFET-input dual operational amplifier in DIP-8 (13 V/µs slew rate, ±18V max).',
  pinoutNote: 'TI TL072CP DIP-8: 1=1OUT, 2=1IN-, 3=1IN+, 4=VCC-, 5=2IN+, 6=2IN-, 7=2OUT, 8=VCC+. Simplified model.',
  tags: ['tl072', 'op-amp', 'jfet', 'audio', 'dip-8', 'ic'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'TL072CP Dual Low-Noise JFET Op-Amp (DIP-8)',
    partNumber: 'TL072CP',
    valueLabel: 'Dual Op-Amp (±18V)',
    category: 'ICs & Logic',
    approxCostUsd: 0.55,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vp = runtime.pinVoltages.VCC_POS ?? 5;
    const vn = runtime.pinVoltages.VCC_NEG ?? 0;
    const diff = (runtime.pinVoltages['1IN_POS'] ?? 0) - (runtime.pinVoltages['1IN_NEG'] ?? 0);
    const outV = Math.min(vp - 1.2, Math.max(vn + 1.2, vn + (vp - vn) * 0.5 + diff * 100));
    return [
      { kind: 'voltage_source', id: `tl072_${instance.instanceId}`, posNode: pinNetMap['1OUT'], negNode: pinNetMap.VCC_NEG, voltage: Math.max(0, outV - vn), seriesResistance: 75, posPinId: '1OUT' },
    ];
  },
  getLiveReading: (runtime) => ({ label: `1OUT ${(runtime.pinVoltages['1OUT'] ?? 0).toFixed(2)}V`, status: 'normal' }),
  renderSvg: () => <GrittyDipIcBody width={WIDTH} height={HEIGHT} title="TL072" subtitle="JFET OpAmp" accent="#38bdf8" />,
};
