import { PartDefinition } from '../types';

export interface Acs712Props extends Record<string, unknown> {
  sensedCurrentA: number;
}

export const acs712Part: PartDefinition<Acs712Props> = {
  id: 'acs712',
  name: 'ACS712 Current Sensor (5A)',
  category: 'input',
  description: 'Hall-effect linear current sensor (OUT = 2.5V + 0.185V/A across IP+ to IP-).',
  pinoutNote: 'ACS712 5-pin module: Screw terminals IP+/IP- (current path, ~1.2mΩ), Header VCC (5V), OUT (analog), GND.',
  tags: ['acs712', 'current', 'hall', 'ammeter', 'sensor'],
  width: 112,
  height: 88,
  defaultProps: { sensedCurrentA: 1.5 },
  propertySchema: [{ key: 'sensedCurrentA', label: 'Simulated Current (A)', type: 'number', unit: 'A', min: -5, max: 5, step: 0.25 }],
  pins: [
    { id: 'ip_pos', name: 'IP+ (Current In)', shortLabel: 'IP+', x: 0, y: 26, side: 'left', electricalType: 'passive' },
    { id: 'ip_neg', name: 'IP- (Current Out)', shortLabel: 'IP-', x: 0, y: 62, side: 'left', electricalType: 'passive' },
    { id: 'vcc', name: 'VCC (+5V)', shortLabel: 'VCC', x: 112, y: 22, side: 'right', electricalType: 'power', maxVoltage: 5.5, optional: false },
    { id: 'out', name: 'OUT (Analog Vout)', shortLabel: 'OUT', x: 112, y: 44, side: 'right', electricalType: 'analog' },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', x: 112, y: 66, side: 'right', electricalType: 'ground', optional: false },
  ],
  bomSpec: () => ({
    partName: 'ACS712ELCTR-05B Hall Current Sensor Module',
    partNumber: 'ACS712-5A',
    valueLabel: '±5A (185 mV/A)',
    category: 'Sensors',
    approxCostUsd: 2.0,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const amps = Math.min(5, Math.max(-5, Number(instance.props.sensedCurrentA ?? 1.5)));
    const vout = 2.5 + amps * 0.185;
    return [
      { kind: 'resistor', id: `acs_shunt_${instance.instanceId}`, nodeA: pinNetMap.ip_pos, nodeB: pinNetMap.ip_neg, resistance: 0.01, pinAId: 'ip_pos', pinBId: 'ip_neg' },
      { kind: 'voltage_source', id: `acs_out_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: vout, seriesResistance: 100, posPinId: 'out' },
    ];
  },
  getLiveReading: (_r, props) => ({ label: `${props.sensedCurrentA ?? 1.5}A → ${(2.5 + (props.sensedCurrentA ?? 1.5) * 0.185).toFixed(2)}V`, status: 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={14} y={8} width={84} height={72} rx={6} fill="#172542" stroke="#0f172a" strokeWidth={2.2} />
      <rect x={10} y={16} width={16} height={54} rx={3} fill="#15803d" stroke="#0f172a" strokeWidth={1.6} />
      <text x={60} y={40} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">ACS712</text>
      <text x={60} y={53} textAnchor="middle" fill="#fb923c" fontSize={7} fontFamily="JetBrains Mono, monospace">{String(instance.props.sensedCurrentA ?? 1.5)}A</text>
    </g>
  ),
};
