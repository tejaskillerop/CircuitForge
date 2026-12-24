import { PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

export interface DipSwitchProps extends Record<string, unknown> {
  sw1: boolean;
  sw2: boolean;
  sw3: boolean;
  sw4: boolean;
}

const LEFT: SimplePinSpec[] = [1, 2, 3, 4].map((n) => ({
  id: `a${n}`,
  name: `Switch ${n} Side A`,
  shortLabel: `A${n}`,
  type: 'passive',
}));

const RIGHT: SimplePinSpec[] = [1, 2, 3, 4].map((n) => ({
  id: `b${n}`,
  name: `Switch ${n} Side B`,
  shortLabel: `B${n}`,
  type: 'passive',
}));

const WIDTH = 92;
const HEIGHT = 92;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 19, 18, 24, 100);

export const dipSwitchPart: PartDefinition<DipSwitchProps> = {
  id: 'dip-switch',
  name: '4-Position DIP Switch',
  category: 'input',
  description: '4-channel SPST DIP switch bank for hardware address/configuration jumpers.',
  pinoutNote: '8-pin DIP-8 4-position switch bank: A1–A4 on left, B1–B4 on right.',
  tags: ['dip switch', 'switch', '4-pos', 'config', 'input'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { sw1: true, sw2: false, sw3: false, sw4: false },
  propertySchema: [
    { key: 'sw1', label: 'SW1 Closed', type: 'boolean' },
    { key: 'sw2', label: 'SW2 Closed', type: 'boolean' },
    { key: 'sw3', label: 'SW3 Closed', type: 'boolean' },
    { key: 'sw4', label: 'SW4 Closed', type: 'boolean' },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: '4-Position SPST DIP Switch',
    partNumber: 'DIP-4P-RED',
    valueLabel: '4× SPST 24V/25mA',
    category: 'Switches & Inputs',
    approxCostUsd: 0.3,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    [1, 2, 3, 4].map((n) => {
      const closed = Boolean(instance.props[`sw${n}` as keyof DipSwitchProps]);
      return {
        kind: 'resistor' as const,
        id: `dip${n}_${instance.instanceId}`,
        nodeA: pinNetMap[`a${n}`],
        nodeB: pinNetMap[`b${n}`],
        resistance: closed ? 0.05 : 1e8,
        pinAId: `a${n}`,
        pinBId: `b${n}`,
      };
    }),
  getLiveReading: (_r, props) => ({
    label: [1, 2, 3, 4].map((n) => (props[`sw${n}` as keyof DipSwitchProps] ? '1' : '0')).join(''),
    status: 'normal',
  }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={12} y={6} width={WIDTH - 24} height={HEIGHT - 12} rx={5} fill="#b91c1c" stroke="#0f172a" strokeWidth={2.2} />
      {[1, 2, 3, 4].map((n, i) => {
        const on = Boolean(instance.props[`sw${n}` as keyof DipSwitchProps]);
        const y = 14 + i * 18;
        return (
          <g key={n}>
            <rect x={24} y={y} width={44} height={10} rx={2} fill="#1e293b" />
            <rect x={on ? 50 : 27} y={y + 1} width={14} height={8} rx={1.5} fill="#f8fafc" />
          </g>
        );
      })}
    </g>
  ),
};
