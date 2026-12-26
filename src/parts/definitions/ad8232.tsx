import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: Analog Devices AD8232 Single-Lead ECG Front End Module (6 pins + 3.5mm TRS Jack)
 */
const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc33', name: '3.3V Supply (Max 3.5V Strictly)', shortLabel: '3V3', type: 'power', maxV: 3.5, optional: false },
    { id: 'output', name: 'OUTPUT (Analog ECG)', shortLabel: 'OUT', type: 'analog', maxV: 3.5 },
    { id: 'lo_neg', name: 'LO- (Lead-Off Neg)', shortLabel: 'LO-', type: 'digital', maxV: 3.5 },
    { id: 'lo_pos', name: 'LO+ (Lead-Off Pos)', shortLabel: 'LO+', type: 'digital', maxV: 3.5 },
    { id: 'sdn', name: 'SDN (Shutdown LOW)', shortLabel: 'SDN', type: 'digital', maxV: 3.5 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 108, startOffset: 20, pitch: 18 }
);

export const ad8232Part: PartDefinition<{ heartRateBpm: number }> = {
  id: 'ad8232',
  name: 'AD8232 ECG Monitor',
  category: 'input',
  description: 'Single-lead biopotential heart rate ECG analog front-end with 3.5mm electrode jack (STRICTLY 3.3V!).',
  pinoutNote:
    'Datasheet Ref: SparkFun / Analog Devices AD8232 6-pin header (GND, 3.3V, OUTPUT, LO-, LO+, SDN). Strictly 2.0V–3.5V supply! Applying 5V permanently damages AD8232.',
  tags: ['ad8232', 'ecg', 'heart', 'biometric', 'medical', 'analog', '3.3v'],
  width: 130,
  height: 108,
  defaultProps: { heartRateBpm: 72 },
  propertySchema: [
    { key: 'heartRateBpm', label: 'Heart Rate', type: 'number', unit: 'BPM', min: 40, max: 180, step: 4 },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: 'AD8232 Single-Lead ECG Heart Monitor',
    partNumber: 'SEN-12650-AD8232',
    valueLabel: '3.3V Strictly • Analog Out',
    category: 'Sensors',
    approxCostUsd: 6.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc33 ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const bpm = Number(instance.props.heartRateBpm ?? 72);
    const vOut = vcc >= 2.0 ? Math.min(3.3, 1.55 + ((bpm - 72) / 140) * 0.5) : 0;
    return [
      { kind: 'resistor', id: `ecg_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc33, nodeB: pinNetMap.gnd, resistance: 5000, pinAId: 'vcc33', pinBId: 'gnd' },
      { kind: 'voltage_source', id: `ecg_out_${instance.instanceId}`, posNode: pinNetMap.output, negNode: pinNetMap.gnd, voltage: vOut, seriesResistance: 40, posPinId: 'output' },
    ];
  },
  getLiveReading: (runtime, props) => {
    const vcc = (runtime.pinVoltages.vcc33 ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc > 3.6 ? `OVERVOLT ${vcc.toFixed(1)}V!` : vcc >= 2.0 ? `${props.heartRateBpm} BPM • ${(runtime.pinVoltages.output ?? 0).toFixed(2)}V` : 'Unpowered',
      status: vcc > 3.6 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const vcc = (runtime.pinVoltages.vcc33 ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if (vcc > 3.6) {
        return [
          {
            id: `ecg_ov_${instance.instanceId}`,
            severity: 'error',
            title: 'AD8232 Over-Voltage! Must Be 3.3V',
            message: `AD8232 is receiving ${vcc.toFixed(2)}V, above its 3.5V max rating.`,
            fixHint: 'Connect pin 3.3V strictly to a 3.3V rail, never 5V.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc33' }],
            wireIds: [],
          },
        ];
      }
      return [];
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc33 ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const on = isRunning && vcc >= 2.0 && vcc <= 3.6;
    return (
      <g>
        <rect x={8} y={10} width={114} height={86} rx={5} fill="#991b1b" stroke="#0b0e14" strokeWidth={2.4} />
        {/* 3.5mm Black Audio TRS Electrode Jack top-left */}
        <rect x={16} y={2} width={28} height={24} rx={2} fill="#181b20" stroke="#0b0e14" strokeWidth={2} />
        <circle cx={30} cy={14} r={6} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1.4} />
        <circle cx={30} cy={14} r={3} fill="#090d16" />
        {/* Center AD8232 QFN + ECG Heart Trace Graphic */}
        <rect x={54} y={32} width={24} height={24} rx={2} fill="#181b20" stroke="#0b0e14" strokeWidth={1.8} />
        <circle cx={96} cy={28} r={4} fill={on ? '#ef4444' : '#334155'} stroke="#0b0e14" strokeWidth={1.2} />
        <path d="M 22 72 L 42 72 L 49 60 L 58 79 L 67 52 L 76 76 L 83 72 L 108 72" fill="none" stroke={on ? '#fde047' : '#cbd5e1'} strokeWidth={1.8} strokeLinejoin="round" />
        <text x={65} y={88} textAnchor="middle" fill="#f8fafc" fontSize={6.4} fontWeight={800} fontFamily="JetBrains Mono, monospace">
          AD8232 • {instance.props.heartRateBpm}BPM
        </text>
      </g>
    );
  },
};
