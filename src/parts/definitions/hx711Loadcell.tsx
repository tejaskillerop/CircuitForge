import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

export interface Hx711Props extends Record<string, unknown> {
  weightGrams: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (2.6V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'sck', name: 'SCK (Serial Clock)', shortLabel: 'SCK', type: 'digital' },
    { id: 'dt', name: 'DT (DOUT Serial Data)', shortLabel: 'DT', type: 'output' },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'e_pos', name: 'E+ (Excitation +)', shortLabel: 'E+', type: 'passive' },
    { id: 'e_neg', name: 'E- (Excitation -)', shortLabel: 'E-', type: 'passive' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 16, pitch: 20 }
);

export const hx711LoadcellPart: PartDefinition<Hx711Props> = {
  id: 'hx711-loadcell',
  name: 'Load Cell + HX711 Scale',
  category: 'input',
  description: '24-bit HX711 Wheatstone bridge ADC paired with strain-gauge load cell (0–5000 g).',
  pinoutNote: 'HX711 + Load Cell module (6 main connections): VCC, SCK, DT, GND, E+, E-. Simplified model.',
  tags: ['hx711', 'load cell', 'weight', 'scale', 'strain gauge', 'sensor'],
  width: 132,
  height: 88,
  defaultProps: { weightGrams: 500 },
  propertySchema: [{ key: 'weightGrams', label: 'Applied Weight (g)', type: 'number', unit: 'g', min: 0, max: 5000, step: 50 }],
  pins: PINS,
  bomSpec: () => ({
    partName: '5kg Load Cell + HX711 24-Bit ADC Amplifier',
    partNumber: 'HX711-5KG',
    valueLabel: '0–5000g 24-Bit',
    category: 'Sensors',
    approxCostUsd: 3.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `hx_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 3500, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: (_r, props) => ({ label: `⚖ ${props.weightGrams ?? 500} g`, status: 'normal' }),
  renderSvg: ({ instance, isRunning }) => (
    <GrittyBoardBody width={132} height={88} title="HX711" subtitle={`⚖ ${String(instance.props.weightGrams ?? 500)} g`} accent="#4ade80" bodyFill="#1b2a24" hasUsb={false} isRunning={isRunning} />
  ),
};
