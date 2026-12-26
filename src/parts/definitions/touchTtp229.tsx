import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: TonTek TTP229 16-Key Capacitive Touch Keypad (8-Pin Header View)
 */
const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (2.4V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (Serial Clock)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sdo', name: 'SDO (Serial Data)', shortLabel: 'SDO', type: 'output' },
    { id: 'out1', name: 'OUT1 (Key 1 Parallel)', shortLabel: 'O1', type: 'output' },
    { id: 'out2', name: 'OUT2 (Key 2 Parallel)', shortLabel: 'O2', type: 'output' },
    { id: 'out3', name: 'OUT3 (Key 3 Parallel)', shortLabel: 'O3', type: 'output' },
    { id: 'out4', name: 'OUT4 (Key 4 Parallel)', shortLabel: 'O4', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 132, startOffset: 16, pitch: 15 }
);

export const touchTtp229Part: PartDefinition<{ activeKey: number }> = {
  id: 'touch-ttp229',
  name: 'TTP229 16-Key Touch Pad',
  category: 'input',
  description: '4×4 capacitive touch keypad with TTP229 IC supporting 2-wire serial (SCL/SDO) or direct key outputs.',
  pinoutNote:
    'Datasheet Ref: TonTek TTP229 module exposing VCC, GND, SCL, SDO + OUT1..OUT4 direct outputs. Simplified interactive key selector (0 = none, 1..16 = pad pressed).',
  tags: ['ttp229', 'touch', 'capacitive', 'keypad', '4x4', 'input'],
  width: 138,
  height: 132,
  defaultProps: { activeKey: 0 },
  propertySchema: [
    { key: 'activeKey', label: 'Touched Key (0=None, 1–16)', type: 'number', min: 0, max: 16, step: 1 },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: 'TTP229 16-Channel Capacitive Touch Keypad',
    partNumber: 'TTP229-LSF-16',
    valueLabel: '2.4–5.5V • 16 Keys',
    category: 'Switches & Inputs',
    approxCostUsd: 1.5,
  }),
  onCanvasInteract: (instance, action) => {
    if (action.type === 'toggle') {
      const next = (Number(instance.props.activeKey ?? 0) + 1) % 17;
      return { activeKey: next };
    }
    return undefined;
  },
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const active = Number(instance.props.activeKey ?? 0);
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `t229_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 2500, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    for (let k = 1; k <= 4; k++) {
      const pid = `out${k}`;
      elements.push({
        kind: 'voltage_source',
        id: `t229_${pid}_${instance.instanceId}`,
        posNode: pinNetMap[pid],
        negNode: pinNetMap.gnd,
        voltage: vcc >= 2.4 && active === k ? vcc : 0,
        seriesResistance: 50,
        posPinId: pid,
      });
    }
    return elements;
  },
  getLiveReading: (_r, props) => ({
    label: Number(props.activeKey ?? 0) > 0 ? `KEY ${props.activeKey} TOUCHED` : 'NO TOUCH',
    status: 'normal',
  }),
  renderSvg: ({ instance }) => {
    const active = Number(instance.props.activeKey ?? 0);
    return (
      <g className="cursor-pointer">
        <rect x={8} y={8} width={122} height={116} rx={5} fill="#172554" stroke="#0b0e14" strokeWidth={2.4} />
        {Array.from({ length: 16 }).map((_, i) => {
          const row = Math.floor(i / 4);
          const col = i % 4;
          const kNum = i + 1;
          const hit = active === kNum;
          return (
            <g key={kNum}>
              <circle
                cx={27 + col * 28}
                cy={26 + row * 23}
                r={10}
                fill={hit ? '#ff7a3d' : '#d97706'}
                stroke="#0b0e14"
                strokeWidth={1.6}
              />
              <text x={27 + col * 28} y={29.5 + row * 23} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={900} fontFamily="JetBrains Mono, monospace">
                {kNum}
              </text>
            </g>
          );
        })}
        <text x={69} y={118} textAnchor="middle" fill="#93c5fd" fontSize={5.4} fontWeight={800} fontFamily="JetBrains Mono, monospace">
          TTP229 CAPACITIVE 16-KEY
        </text>
      </g>
    );
  },
};
