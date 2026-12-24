import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

export interface PirProps extends Record<string, unknown> {
  motionPct: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (4.5V–20V)', shortLabel: 'VCC', type: 'power', maxV: 20, optional: false },
    { id: 'out', name: 'OUT (3.3V Digital HIGH on Motion)', shortLabel: 'OUT', type: 'digital' },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 26, pitch: 24 }
);

export const pirSensorPart: PartDefinition<PirProps> = {
  id: 'pir-sensor',
  name: 'HC-SR501 PIR Motion Sensor',
  category: 'input',
  description: 'Pyroelectric infrared motion detector (outputs 3.3V HIGH when motion level >= 50%).',
  pinoutNote: 'HC-SR501 3-pin header: VCC (5V–20V), OUT (3.3V logic), GND.',
  tags: ['pir', 'hc-sr501', 'motion', 'infrared', 'security', 'sensor'],
  width: 100,
  height: 96,
  defaultProps: { motionPct: 75 },
  propertySchema: [{ key: 'motionPct', label: 'Motion Activity (%)', type: 'number', unit: '%', min: 0, max: 100, step: 5 }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'HC-SR501 PIR Motion Detector Module',
    partNumber: 'HC-SR501',
    valueLabel: '5–20V In / 3.3V Out',
    category: 'Sensors',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const triggered = Number(instance.props.motionPct ?? 75) >= 50;
    return [
      { kind: 'resistor', id: `pir_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 15000, pinAId: 'vcc', pinBId: 'gnd' },
      { kind: 'voltage_source', id: `pir_out_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: triggered ? 3.3 : 0, seriesResistance: 45, posPinId: 'out' },
    ];
  },
  getLiveReading: (_r, props) => ({ label: (props.motionPct ?? 75) >= 50 ? 'MOTION (3.3V)' : 'IDLE (0V)', status: 'normal' }),
  renderSvg: ({ instance }) => {
    const active = Number(instance.props.motionPct ?? 75) >= 50;
    return (
      <g>
        <rect x={12} y={8} width={76} height={70} rx={8} fill="#1b3a2b" stroke="#0f172a" strokeWidth={2.2} />
        <circle cx={50} cy={43} r={24} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.8} />
        <circle cx={50} cy={43} r={16} fill={active ? '#fb923c' : '#94a3b8'} fillOpacity={0.35} stroke="#64748b" strokeWidth={1} strokeDasharray="3 2" />
      </g>
    );
  },
};
