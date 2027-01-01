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
  model3d: { kind: 'servo' },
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
        {/* 3-wire flat Futaba/JR cable (Orange SIG, Red +5V, Brown GND) */}
        <line x1="0" y1="20" x2="18" y2="20" stroke="#0b0e14" strokeWidth="5.4" strokeLinecap="round" />
        <line x1="0" y1="20" x2="18" y2="20" stroke="#f97316" strokeWidth="2.8" strokeLinecap="round" />
        <line x1="0" y1="40" x2="18" y2="40" stroke="#0b0e14" strokeWidth="5.4" strokeLinecap="round" />
        <line x1="0" y1="40" x2="18" y2="40" stroke="#ef4444" strokeWidth="2.8" strokeLinecap="round" />
        <line x1="0" y1="60" x2="18" y2="60" stroke="#0b0e14" strokeWidth="5.4" strokeLinecap="round" />
        <line x1="0" y1="60" x2="18" y2="60" stroke="#78350f" strokeWidth="2.8" strokeLinecap="round" />

        {/* Side Mounting Ears & Slotted Screws */}
        <rect x="13" y="25" width="74" height="22" rx="3" fill="#1d4ed8" stroke="#0b0e14" strokeWidth="2" />
        <circle cx="17" cy="36" r="2.2" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1" />
        <circle cx="83" cy="36" r="2.2" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1" />

        {/* Matte Blue SG90 Polymer Body + Stepped Gearbox */}
        <rect x="18" y="8" width="64" height="54" rx="5" fill="#0284c7" stroke="#0b0e14" strokeWidth="2.4" />
        <rect x="20" y="11" width="60" height="4" fill="#38bdf8" opacity="0.35" />
        <text x="22" y="21" fontSize="5" fontWeight="800" fill="#fed7aa" fontFamily="JetBrains Mono, monospace">S</text>
        <text x="22" y="42" fontSize="5" fontWeight="800" fill="#fecaca" fontFamily="JetBrains Mono, monospace">+</text>
        <text x="22" y="57" fontSize="5" fontWeight="800" fill="#e2e8f0" fontFamily="JetBrains Mono, monospace">−</text>
        <circle cx="62" cy="36" r="14.5" fill="#0369a1" stroke="#0b0e14" strokeWidth="2" />
        <circle cx="46" cy="36" r="7.5" fill="#075985" stroke="#0b0e14" strokeWidth="1.6" />

        {/* Rotating White Nylon Control Horn + Brass Center Screw */}
        <g transform={`translate(62, 36) rotate(${angle - 90})`}>
          <path d="M -5 -22 L 5 -22 L 6 4 L -6 4 Z" fill="#f1f5f9" stroke="#0b0e14" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="0" cy="-17" r="1.4" fill="#334155" />
          <circle cx="0" cy="-12" r="1.4" fill="#334155" />
          <circle r="5" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.4" />
          <circle r="2.5" fill="#ff7a3d" />
        </g>

        <rect x="22" y="45" width="32" height="12" rx="2" fill="#0f172a" stroke="#0b0e14" strokeWidth="1.2" />
        <text x="38" y="53.5" textAnchor="middle" fill="#f8fafc" fontSize="6.8" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          SG90 {angle}°
        </text>
      </g>
    );
  },
};
