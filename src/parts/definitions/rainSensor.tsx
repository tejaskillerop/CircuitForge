import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

export interface RainProps extends Record<string, unknown> {
  rainPct: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'do_pin', name: 'DO (Digital Rain Detect)', shortLabel: 'DO', type: 'digital' },
    { id: 'ao_pin', name: 'AO (Analog Rain)', shortLabel: 'AO', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 20, pitch: 22 }
);

export const rainSensorPart: PartDefinition<RainProps> = {
  id: 'rain-sensor',
  name: 'Raindrop Sensor Module',
  category: 'input',
  description: 'Conductive trace raindrop detector board with LM393 comparator & analog/digital outputs.',
  pinoutNote: '4-pin raindrop sensor: VCC (3.3–5V), GND, DO, AO.',
  tags: ['rain', 'water', 'raindrop', 'weather', 'sensor'],
  width: 108,
  height: 92,
  defaultProps: { rainPct: 20 },
  propertySchema: [{ key: 'rainPct', label: 'Rain Intensity (%)', type: 'number', unit: '%', min: 0, max: 100, step: 5 }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Raindrop Water Sensor Module',
    partNumber: 'YL-83-RAIN',
    valueLabel: '3.3–5V AO/DO',
    category: 'Sensors',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const r = Math.min(100, Math.max(0, Number(instance.props.rainPct ?? 20))) / 100;
    return [
      { kind: 'voltage_source', id: `rain_ao_${instance.instanceId}`, posNode: pinNetMap.ao_pin, negNode: pinNetMap.gnd, voltage: 4.8 - r * 3.8, seriesResistance: 100, posPinId: 'ao_pin' },
      { kind: 'voltage_source', id: `rain_do_${instance.instanceId}`, posNode: pinNetMap.do_pin, negNode: pinNetMap.gnd, voltage: r >= 0.3 ? 0 : 5, seriesResistance: 50, posPinId: 'do_pin' },
    ];
  },
  getLiveReading: (_r, props) => ({ label: `Rain ${props.rainPct ?? 20}%`, status: 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={12} y={8} width={84} height={66} rx={6} fill="#1e2430" stroke="#0f172a" strokeWidth={2.2} />
      {[24, 34, 44, 54, 64, 74, 84].map((x) => (
        <line key={x} x1={x} y1={16} x2={x} y2={58} stroke="#facc15" strokeWidth={2.5} />
      ))}
      <text x={54} y={69} textAnchor="middle" fill="#38bdf8" fontSize={7} fontWeight={800} fontFamily="JetBrains Mono, monospace">RAIN {String(instance.props.rainPct ?? 20)}%</text>
    </g>
  ),
};
