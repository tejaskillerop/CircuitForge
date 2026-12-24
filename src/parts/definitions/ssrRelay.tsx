import { PartDefinition } from '../types';

export const ssrRelayPart: PartDefinition = {
  id: 'ssr-relay',
  name: 'Solid State Relay (SSR-25DA)',
  category: 'ic',
  description: 'Opto-isolated Solid State Relay (3–32V DC control input switches isolated load terminals).',
  pinoutNote: 'Fotek SSR-25DA 4-terminal layout: Input DC+ (3), Input DC- (4); Load AC1 (1), Load AC2 (2).',
  tags: ['ssr', 'solid state relay', 'relay', 'opto', 'isolated', 'ac'],
  width: 112,
  height: 78,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'dc_pos', name: 'Pin 3: Control + (3–32V DC)', shortLabel: 'DC+', x: 0, y: 24, side: 'left', electricalType: 'digital', maxVoltage: 32 },
    { id: 'dc_neg', name: 'Pin 4: Control - (GND)', shortLabel: 'DC-', x: 0, y: 54, side: 'left', electricalType: 'ground' },
    { id: 'ac1', name: 'Pin 1: Load Terminal 1', shortLabel: 'L1', x: 112, y: 24, side: 'right', electricalType: 'passive' },
    { id: 'ac2', name: 'Pin 2: Load Terminal 2', shortLabel: 'L2', x: 112, y: 54, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: () => ({
    partName: 'SSR-25DA Solid State Relay',
    partNumber: 'SSR-25DA',
    valueLabel: '3–32VDC In / 25A Load',
    category: 'Transistors & Power',
    approxCostUsd: 4.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vin = (runtime.pinVoltages.dc_pos ?? 0) - (runtime.pinVoltages.dc_neg ?? 0);
    return [
      { kind: 'diode', id: `ssr_led_${instance.instanceId}`, anodeNode: pinNetMap.dc_pos, cathodeNode: pinNetMap.dc_neg, forwardVoltage: 1.3, onResistance: 220, anodePinId: 'dc_pos', cathodePinId: 'dc_neg' },
      { kind: 'resistor', id: `ssr_sw_${instance.instanceId}`, nodeA: pinNetMap.ac1, nodeB: pinNetMap.ac2, resistance: vin >= 2.8 ? 0.2 : 1e8, pinAId: 'ac1', pinBId: 'ac2' },
    ];
  },
  getLiveReading: (runtime) => {
    const vin = (runtime.pinVoltages.dc_pos ?? 0) - (runtime.pinVoltages.dc_neg ?? 0);
    return { label: vin >= 2.8 ? 'SSR ON (Closed)' : 'SSR OFF', status: 'normal' };
  },
  renderSvg: ({ runtime, isRunning }) => {
    const on = isRunning && ((runtime.pinVoltages.dc_pos ?? 0) - (runtime.pinVoltages.dc_neg ?? 0)) >= 2.8;
    return (
      <g>
        <rect x={14} y={8} width={84} height={62} rx={6} fill="#cbd5e1" stroke="#0f172a" strokeWidth={2.4} />
        <rect x={24} y={18} width={64} height={42} rx={4} fill="#1e2430" stroke="#0f172a" strokeWidth={1.6} />
        <text x={56} y={37} textAnchor="middle" fill="#f8fafc" fontSize={9} fontWeight={800} fontFamily="JetBrains Mono, monospace">SSR-25</text>
        <circle cx={56} cy={49} r={3.5} fill={on ? '#ef4444' : '#475569'} />
      </g>
    );
  },
};
