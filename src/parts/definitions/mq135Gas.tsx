import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

export interface Mq135Props extends Record<string, unknown> {
  aqiPpm: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (+5V Heater)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'do_pin', name: 'DO (Digital Alert)', shortLabel: 'DO', type: 'digital' },
    { id: 'ao_pin', name: 'AO (Analog Voltage)', shortLabel: 'AO', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 20, pitch: 22 }
);

export const mq135GasPart: PartDefinition<Mq135Props> = {
  id: 'mq135-gas',
  name: 'MQ-135 Air Quality Sensor',
  category: 'input',
  description: 'Air quality / NH3 / NOx / benzene / CO2 hazardous gas sensor with analog & digital outs.',
  pinoutNote: 'MQ-135 4-pin module: VCC (5V), GND, DO, AO.',
  tags: ['mq135', 'air quality', 'co2', 'gas', 'aqi', 'sensor'],
  width: 108,
  height: 96,
  defaultProps: { aqiPpm: 420 },
  propertySchema: [{ key: 'aqiPpm', label: 'CO2 / Air Quality (ppm)', type: 'number', unit: 'ppm', min: 100, max: 2000, step: 50 }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'MQ-135 Air Quality Sensor Module',
    partNumber: 'MQ-135-MOD',
    valueLabel: '10–1000 ppm (5V)',
    category: 'Sensors',
    approxCostUsd: 2.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const ppm = Math.min(2000, Math.max(100, Number(instance.props.aqiPpm ?? 420)));
    const aoV = 0.4 + ((ppm - 100) / 1900) * 4.3;
    return [
      { kind: 'resistor', id: `mq135_ht_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 33, pinAId: 'vcc', pinBId: 'gnd' },
      { kind: 'voltage_source', id: `mq135_ao_${instance.instanceId}`, posNode: pinNetMap.ao_pin, negNode: pinNetMap.gnd, voltage: aoV, seriesResistance: 100, posPinId: 'ao_pin' },
      { kind: 'voltage_source', id: `mq135_do_${instance.instanceId}`, posNode: pinNetMap.do_pin, negNode: pinNetMap.gnd, voltage: ppm >= 1000 ? 0 : 5, seriesResistance: 50, posPinId: 'do_pin' },
    ];
  },
  getLiveReading: (_r, props) => ({ label: `${props.aqiPpm ?? 420} ppm AQI`, status: (props.aqiPpm ?? 420) >= 1000 ? 'warning' : 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={12} y={8} width={84} height={70} rx={6} fill="#3b161e" stroke="#0f172a" strokeWidth={2.2} />
      <circle cx={54} cy={40} r={20} fill="#94a3b8" stroke="#0f172a" strokeWidth={2} />
      <text x={54} y={43} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">MQ-135</text>
      <text x={54} y={71} textAnchor="middle" fill="#fb923c" fontSize={6.5} fontFamily="JetBrains Mono, monospace">{String(instance.props.aqiPpm ?? 420)} ppm</text>
    </g>
  ),
};
