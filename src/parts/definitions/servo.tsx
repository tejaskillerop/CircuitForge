import { Diagnostic, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface ServoProps extends Record<string, unknown> {
  angle: number;
}

export const servoPart: PartDefinition<ServoProps> = {
  id: 'servo',
  name: 'Micro Servo (SG90)',
  category: 'output',
  description: 'TowerPro SG90 positional servo controlled by PWM signal (0°–180°).',
  pinoutNote:
    'TowerPro SG90 standard 3-wire JR/Futaba connector: Orange = Signal (PWM 50Hz), Red = Power (+4.8V–6.0V), Brown = Ground (0V).',
  tags: ['servo', 'sg90', 'pwm', 'motor', 'actuator'],
  width: 90,
  height: 70,
  defaultProps: {
    angle: 90,
  },
  propertySchema: [
    {
      key: 'angle',
      label: 'Target Angle',
      type: 'number',
      unit: '°',
      min: 0,
      max: 180,
      step: 5,
    },
  ],
  pins: [
    {
      id: 'sig',
      name: 'Signal (PWM)',
      shortLabel: 'SIG',
      x: 0,
      y: 20,
      side: 'left',
      electricalType: 'pwm',
      isInductiveLoad: false,
    },
    {
      id: 'vcc',
      name: 'Power (+5V)',
      shortLabel: 'VCC',
      x: 0,
      y: 40,
      side: 'left',
      electricalType: 'power',
      maxVoltage: 6.5,
    },
    {
      id: 'gnd',
      name: 'Ground (0V)',
      shortLabel: 'GND',
      x: 0,
      y: 60,
      side: 'left',
      electricalType: 'ground',
    },
  ],
  bomSpec: () => ({
    partName: 'SG90 Micro Servo Motor',
    partNumber: 'SG90-9G',
    valueLabel: '4.8–6V / 180° PWM',
    category: 'Output',
    approxCostUsd: 2.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    {
      kind: 'resistor',
      id: `srv_pwr_${instance.instanceId}`,
      nodeA: pinNetMap.vcc,
      nodeB: pinNetMap.gnd,
      resistance: 120,
      pinAId: 'vcc',
      pinBId: 'gnd',
    },
    {
      kind: 'resistor',
      id: `srv_sig_${instance.instanceId}`,
      nodeA: pinNetMap.sig,
      nodeB: pinNetMap.gnd,
      resistance: 20_000,
      pinAId: 'sig',
      pinBId: 'gnd',
    },
  ],
  getLiveReading: (runtime, props) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const powered = vcc >= 4;
    const sigV = runtime.pinVoltages.sig ?? 0;
    const computedAngle = powered ? Math.min(180, Math.max(0, Math.round((sigV / 5) * 180) || Number(props.angle ?? 90))) : 0;
    return {
      label: powered ? `${computedAngle}° • ${formatVoltage(vcc)}` : `Unpowered (${formatVoltage(vcc)})`,
      status: vcc > 6.5 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if (vcc > 6.5) {
        diagnostics.push({
          id: `srv_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'Servo Over-Voltage!',
          message: `SG90 Servo is receiving ${formatVoltage(vcc)} (safe limit is 4.8V–6.0V).`,
          fixHint: 'Power the servo from a 5V rail instead of a 9V+ battery.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const sigV = runtime.pinVoltages.sig ?? 0;
    const angle = isRunning && vcc >= 4
      ? (sigV > 0.2 ? Math.min(180, Math.round((sigV / 5) * 180)) : Number(instance.props.angle ?? 90))
      : Number(instance.props.angle ?? 90);
    return (
      <g>
        <line x1="0" y1="20" x2="18" y2="20" stroke="#f97316" strokeWidth="3" strokeLinecap="round" />
        <line x1="0" y1="40" x2="18" y2="40" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
        <line x1="0" y1="60" x2="18" y2="60" stroke="#78350f" strokeWidth="3" strokeLinecap="round" />
        <text x="12" y="17" fontSize="5.5" fontWeight="700" fill="#fb923c" fontFamily="JetBrains Mono, monospace">ORG</text>
        <text x="12" y="37" fontSize="5.5" fontWeight="700" fill="#f87171" fontFamily="JetBrains Mono, monospace">RED</text>
        <text x="12" y="57" fontSize="5.5" fontWeight="700" fill="#a16207" fontFamily="JetBrains Mono, monospace">BRN</text>
        <rect x="18" y="10" width="66" height="54" rx="9" fill="rgba(2, 132, 199, 0.85)" stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" />
        <rect x="22" y="13" width="58" height="7" rx="3" fill="rgba(255,255,255,0.22)" />
        <circle cx="58" cy="37" r="14" fill="#0369a1" stroke="#38bdf8" strokeWidth="1" />
        <g transform={`translate(58, 37) rotate(${angle - 90})`}>
          <rect x="-4" y="-20" width="8" height="24" rx="4" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" />
          <circle r="4" fill="#ff7a3d" />
        </g>
        <text x="34" y="42" fill="#e0f2fe" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          SG90
        </text>
      </g>
    );
  },
};
