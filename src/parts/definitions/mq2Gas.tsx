import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

export interface GasProps extends Record<string, unknown> {
  gasPpm: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (+5V Heater)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'do_pin', name: 'DO (Digital Threshold)', shortLabel: 'DO', type: 'digital' },
    { id: 'ao_pin', name: 'AO (Analog Voltage)', shortLabel: 'AO', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 20, pitch: 22 }
);

export const mq2GasPart: PartDefinition<GasProps> = {
  id: 'mq2-gas',
  name: 'MQ-2 Smoke & LPG Gas Sensor',
  category: 'input',
  description: 'Combustible gas / smoke sensor (LPG, propane, methane, H2) with analog & digital outputs.',
  pinoutNote: 'MQ-2 4-pin module: VCC (5V heater ~150mA), GND, DO, AO.',
  tags: ['mq2', 'gas', 'smoke', 'lpg', 'sensor'],
  width: 108,
  height: 96,
  defaultProps: { gasPpm: 250 },
  propertySchema: [{ key: 'gasPpm', label: 'Gas / Smoke (ppm)', type: 'number', unit: 'ppm', min: 0, max: 2000, step: 50 }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'MQ-2 Flammable Gas & Smoke Sensor Module',
    partNumber: 'MQ-2-MOD',
    valueLabel: '300–10000 ppm (5V)',
    category: 'Sensors',
    approxCostUsd: 2.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const ppm = Math.min(2000, Math.max(0, Number(instance.props.gasPpm ?? 250)));
    const aoV = 0.5 + (ppm / 2000) * 4.2;
    return [
      { kind: 'resistor', id: `mq2_ht_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 33, pinAId: 'vcc', pinBId: 'gnd' },
      { kind: 'voltage_source', id: `mq2_ao_${instance.instanceId}`, posNode: pinNetMap.ao_pin, negNode: pinNetMap.gnd, voltage: aoV, seriesResistance: 100, posPinId: 'ao_pin' },
      { kind: 'voltage_source', id: `mq2_do_${instance.instanceId}`, posNode: pinNetMap.do_pin, negNode: pinNetMap.gnd, voltage: ppm >= 600 ? 0 : 5, seriesResistance: 50, posPinId: 'do_pin' },
    ];
  },
  getLiveReading: (_r, props) => ({ label: `${props.gasPpm ?? 250} ppm`, status: (props.gasPpm ?? 250) >= 600 ? 'warning' : 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={12} y={8} width={84} height={70} rx={6} fill="#172542" stroke="#0f172a" strokeWidth={2.2} />
      <circle cx={54} cy={40} r={20} fill="#94a3b8" stroke="#0f172a" strokeWidth={2} />
      <circle cx={54} cy={40} r={14} fill="#475569" stroke="#cbd5e1" strokeWidth={1} strokeDasharray="2 2" />
      <text x={54} y={43} textAnchor="middle" fill="#f8fafc" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">MQ-2</text>
      <text x={54} y={71} textAnchor="middle" fill="#fb923c" fontSize={6.5} fontFamily="JetBrains Mono, monospace">{String(instance.props.gasPpm ?? 250)} ppm</text>
    </g>
  ),
};
