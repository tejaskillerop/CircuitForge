import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

export interface SoilProps extends Record<string, unknown> {
  moisturePct: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'do_pin', name: 'DO (Digital Wet Alert)', shortLabel: 'DO', type: 'digital' },
    { id: 'ao_pin', name: 'AO (Analog Moisture)', shortLabel: 'AO', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 20, pitch: 22 }
);

export const soilMoisturePart: PartDefinition<SoilProps> = {
  id: 'soil-moisture',
  name: 'Soil Moisture Sensor',
  category: 'input',
  description: 'Capacitive/resistive soil moisture probe (analog voltage drops as soil gets wetter).',
  pinoutNote: '4-pin soil moisture module: VCC (3.3–5V), GND, DO, AO.',
  tags: ['soil', 'moisture', 'plant', 'garden', 'humidity', 'sensor'],
  width: 108,
  height: 96,
  defaultProps: { moisturePct: 45 },
  propertySchema: [{ key: 'moisturePct', label: 'Soil Moisture (%)', type: 'number', unit: '%', min: 0, max: 100, step: 5 }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Soil Moisture Sensor Probe + LM393',
    partNumber: 'FC-28-SOIL',
    valueLabel: '3.3–5V AO/DO',
    category: 'Sensors',
    approxCostUsd: 1.4,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const m = Math.min(100, Math.max(0, Number(instance.props.moisturePct ?? 45))) / 100;
    const aoV = 4.5 - m * 3.5;
    return [
      { kind: 'voltage_source', id: `soil_ao_${instance.instanceId}`, posNode: pinNetMap.ao_pin, negNode: pinNetMap.gnd, voltage: aoV, seriesResistance: 100, posPinId: 'ao_pin' },
      { kind: 'voltage_source', id: `soil_do_${instance.instanceId}`, posNode: pinNetMap.do_pin, negNode: pinNetMap.gnd, voltage: m >= 0.5 ? 0 : 5, seriesResistance: 50, posPinId: 'do_pin' },
    ];
  },
  getLiveReading: (_r, props) => ({ label: `Moisture ${props.moisturePct ?? 45}%`, status: 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={16} y={8} width={76} height={36} rx={5} fill="#1e2430" stroke="#0f172a" strokeWidth={2.2} />
      <rect x={28} y={44} width={16} height={38} rx={3} fill="#b45309" stroke="#0f172a" strokeWidth={1.6} />
      <rect x={64} y={44} width={16} height={38} rx={3} fill="#b45309" stroke="#0f172a" strokeWidth={1.6} />
      <text x={54} y={29} textAnchor="middle" fill="#38bdf8" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">SOIL {String(instance.props.moisturePct ?? 45)}%</text>
    </g>
  ),
};
