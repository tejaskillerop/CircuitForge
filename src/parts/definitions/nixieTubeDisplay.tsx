import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (+5V USB Safe Module)', shortLabel: '5V', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'din', name: 'DIN (Serial Digit Data)', shortLabel: 'DIN', type: 'digital' },
    { id: 'clk', name: 'CLK (Serial Clock)', shortLabel: 'CLK', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 120, startOffset: 16, pitch: 18 }
);

export const nixieTubeDisplayPart: PartDefinition<{ digit: string }> = {
  id: 'nixie-tube-display',
  name: 'Nixie-Style Glow Tube (5V)',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://tubehobby.com/datasheets/in14.pdf',
  description: 'Retro IN-14-inspired amber Nixie-style numeric module operating safely on 5V logic.',
  pinoutNote: 'Datasheet Ref: Retro IN-14 style safe 5V educational tube (no 170V anode boost needed). Simplified digit glow.',
  tags: ['nixie', 'tube', 'digit', 'retro', 'amber', 'display'],
  width: 86,
  height: 120,
  defaultProps: { digit: '7' },
  propertySchema: [{ key: 'digit', label: 'Displayed Digit (0–9)', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({ partName: '5V Safe Nixie-Style Tube Module', partNumber: 'NIXIE-5V-MOD', valueLabel: '5V • Safe Neon Sim', category: 'Displays', approxCostUsd: 14.0 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `nix_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 110, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'Nixie-Style Tube (5V)', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.2, maxV: 5.5 })],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const active = isRunning && v >= 4.0;
    return (
      <g>
        <rect x={22} y={10} width={42} height={74} rx={18} fill={active ? '#431407' : '#1e293b'} stroke="#090d16" strokeWidth={2.5} />
        <rect x={16} y={80} width={54} height={28} rx={4} fill="#334155" stroke="#090d16" strokeWidth={2.2} />
        <text x={43} y={58} textAnchor="middle" fill={active ? '#fb923c' : '#64748b'} fontSize={32} fontWeight={800} fontFamily="JetBrains Mono, monospace">
          {String(instance.props.digit || '7').slice(0, 1)}
        </text>
        <text x={43} y={97} textAnchor="middle" fill="#e2e8f0" fontSize={6.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">NIXIE 5V</text>
      </g>
    );
  },
};
