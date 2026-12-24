import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

export interface FlameProps extends Record<string, unknown> {
  flamePct: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'do_pin', name: 'DO (Digital Fire Alert)', shortLabel: 'DO', type: 'digital' },
    { id: 'ao_pin', name: 'AO (Analog IR Level)', shortLabel: 'AO', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 20, pitch: 22 }
);

export const flameSensorPart: PartDefinition<FlameProps> = {
  id: 'flame-sensor',
  name: 'IR Flame Sensor (KY-026)',
  category: 'input',
  description: '760–1100 nm infrared flame detector module with analog & digital fire outputs.',
  pinoutNote: '4-pin flame sensor: VCC (3.3–5V), GND, DO, AO.',
  tags: ['flame', 'fire', 'ir', 'ky-026', 'safety', 'sensor'],
  width: 108,
  height: 92,
  defaultProps: { flamePct: 10 },
  propertySchema: [{ key: 'flamePct', label: 'Flame IR Intensity (%)', type: 'number', unit: '%', min: 0, max: 100, step: 5 }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'IR Flame Fire Detector Sensor (YG1006)',
    partNumber: 'KY-026-FLAME',
    valueLabel: '760–1100nm IR',
    category: 'Sensors',
    approxCostUsd: 1.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const f = Math.min(100, Math.max(0, Number(instance.props.flamePct ?? 10))) / 100;
    return [
      { kind: 'voltage_source', id: `flm_ao_${instance.instanceId}`, posNode: pinNetMap.ao_pin, negNode: pinNetMap.gnd, voltage: 4.8 - f * 4.3, seriesResistance: 100, posPinId: 'ao_pin' },
      { kind: 'voltage_source', id: `flm_do_${instance.instanceId}`, posNode: pinNetMap.do_pin, negNode: pinNetMap.gnd, voltage: f >= 0.4 ? 0 : 5, seriesResistance: 50, posPinId: 'do_pin' },
    ];
  },
  getLiveReading: (_r, props) => ({ label: `Flame ${props.flamePct ?? 10}%`, status: (props.flamePct ?? 10) >= 40 ? 'danger' : 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={12} y={8} width={84} height={66} rx={6} fill="#1e2430" stroke="#0f172a" strokeWidth={2.2} />
      <circle cx={40} cy={38} r={10} fill="#090d16" stroke="#334155" strokeWidth={2} />
      <text x={72} y={42} textAnchor="middle" fill="#ef4444" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">🔥 {String(instance.props.flamePct ?? 10)}%</text>
    </g>
  ),
};
