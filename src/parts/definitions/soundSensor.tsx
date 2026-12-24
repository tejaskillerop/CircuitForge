import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

export interface SoundProps extends Record<string, unknown> {
  soundDb: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'ao_pin', name: 'AO (Analog Audio Envelope)', shortLabel: 'AO', type: 'analog' },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: 'VCC (+5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'do_pin', name: 'DO (Digital Clap Trigger)', shortLabel: 'DO', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 20, pitch: 22 }
);

export const soundSensorPart: PartDefinition<SoundProps> = {
  id: 'sound-sensor',
  name: 'KY-037 Sound Mic Sensor',
  category: 'input',
  description: 'Electret microphone sound sensor with analog envelope & digital threshold outputs.',
  pinoutNote: 'KY-037 / KY-038 4-pin module: AO, GND, + (VCC), DO.',
  tags: ['sound', 'mic', 'microphone', 'ky-037', 'audio', 'sensor'],
  width: 108,
  height: 92,
  defaultProps: { soundDb: 55 },
  propertySchema: [{ key: 'soundDb', label: 'Sound Level (dB)', type: 'number', unit: 'dB', min: 30, max: 110, step: 2 }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'KY-037 High-Sensitivity Sound Sensor',
    partNumber: 'KY-037',
    valueLabel: '3.3–5V AO/DO Mic',
    category: 'Sensors',
    approxCostUsd: 1.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const db = Math.min(110, Math.max(30, Number(instance.props.soundDb ?? 55)));
    const aoV = 0.3 + ((db - 30) / 80) * 4.2;
    return [
      { kind: 'voltage_source', id: `snd_ao_${instance.instanceId}`, posNode: pinNetMap.ao_pin, negNode: pinNetMap.gnd, voltage: aoV, seriesResistance: 100, posPinId: 'ao_pin' },
      { kind: 'voltage_source', id: `snd_do_${instance.instanceId}`, posNode: pinNetMap.do_pin, negNode: pinNetMap.gnd, voltage: db >= 75 ? 5.0 : 0, seriesResistance: 50, posPinId: 'do_pin' },
    ];
  },
  getLiveReading: (_r, props) => ({ label: `${props.soundDb ?? 55} dB`, status: (props.soundDb ?? 55) >= 85 ? 'warning' : 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={12} y={8} width={84} height={66} rx={6} fill="#3b161e" stroke="#0f172a" strokeWidth={2.2} />
      <circle cx={40} cy={38} r={14} fill="#94a3b8" stroke="#0f172a" strokeWidth={2} />
      <circle cx={40} cy={38} r={9} fill="#1e293b" />
      <text x={72} y={42} textAnchor="middle" fill="#fb923c" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">{String(instance.props.soundDb ?? 55)}dB</text>
    </g>
  ),
};
