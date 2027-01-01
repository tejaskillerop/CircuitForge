import { Diagnostic, PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

/**
 * Datasheet Reference: Mabuchi FA-130RA Brushed DC Hobby Motor
 * - Pins: Pin 1 Positive brush terminal ('a', M+), Pin 2 Negative brush terminal ('b', M-)
 * - Typical hobby winding DCR ~24Ω, rated 3V–12V DC. Inductive load: drive via L293D/MOSFET + flyback diode.
 */
export interface DcMotorProps extends Record<string, unknown> {
  windingResistance: number;
  ratedVoltage: number;
}

export const dcMotorPart: PartDefinition<DcMotorProps> = {
  id: 'dc-motor',
  name: 'DC Motor',
  category: 'output',
  description: 'Brushed DC motor whose rotor speed scales with applied voltage.',
  pinoutNote:
    'Datasheet Ref: FA-130RA two-terminal brushed DC motor (M+ / M-). Reversing polarity reverses shaft direction. Drive via H-bridge/transistor.',
  tags: ['motor', 'dc', 'actuator', 'wheel', 'output', 'inductive'],
  model3d: { kind: 'dc-motor' },
  width: 96,
  height: 84,
  defaultProps: {
    windingResistance: 24,
    ratedVoltage: 9,
  },
  propertySchema: [
    { key: 'windingResistance', label: 'Winding Resistance', type: 'number', unit: 'Ω', min: 4, max: 200, step: 2 },
    { key: 'ratedVoltage', label: 'Rated Voltage', type: 'number', unit: 'V', min: 3, max: 24, step: 1 },
  ],
  pins: [
    { id: 'a', name: 'Terminal A (M+)', shortLabel: 'M+', x: 0, y: 30, side: 'left', electricalType: 'passive', isInductiveLoad: true, maxCurrentMa: 600 },
    { id: 'b', name: 'Terminal B (M-)', shortLabel: 'M-', x: 0, y: 54, side: 'left', electricalType: 'passive', isInductiveLoad: true },
  ],
  bomSpec: (props) => ({
    partName: `130-Size Hobby DC Motor (${props.ratedVoltage}V)`,
    partNumber: 'FA-130RA',
    valueLabel: `${props.ratedVoltage}V / ${props.windingResistance}Ω`,
    category: 'Output',
    approxCostUsd: 2.0,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    {
      kind: 'resistor',
      id: `mot_${instance.instanceId}`,
      nodeA: pinNetMap.a,
      nodeB: pinNetMap.b,
      resistance: Math.max(4, Number(instance.props.windingResistance ?? 24)),
      pinAId: 'a',
      pinBId: 'b',
    },
  ],
  getLiveReading: (runtime, props) => {
    const dv = (runtime.pinVoltages.a ?? 0) - (runtime.pinVoltages.b ?? 0);
    const rpm = Math.round((Math.abs(dv) / Math.max(1, Number(props.ratedVoltage ?? 9))) * 240);
    const i = Math.abs(runtime.pinCurrents.a ?? 0);
    return {
      label: `${rpm} RPM • ${formatVoltage(dv)} (${formatCurrent(i)})`,
      status: Math.abs(dv) > Number(props.ratedVoltage ?? 9) * 1.4 ? 'warning' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const dv = Math.abs((runtime.pinVoltages.a ?? 0) - (runtime.pinVoltages.b ?? 0));
      const rated = Number(instance.props.ratedVoltage ?? 9);
      if (dv > rated * 1.4) {
        diagnostics.push({
          id: `mot_ov_${instance.instanceId}`,
          severity: 'warning',
          title: 'Motor Over-Voltage',
          message: `DC Motor is running at ${formatVoltage(dv)}, well above its ${rated}V rating.`,
          fixHint: 'Lower the motor supply voltage or add PWM speed control via an L293D driver.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'a' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const dv = (runtime.pinVoltages.a ?? 0) - (runtime.pinVoltages.b ?? 0);
    const rpm = Math.round((Math.abs(dv) / Math.max(1, Number(instance.props.ratedVoltage ?? 9))) * 240);
    const spinning = isRunning && Math.abs(dv) > 0.6;
    const dur = Math.max(0.2, 2.2 / Math.max(0.5, Math.abs(dv))).toFixed(2);
    const overvolt = isRunning && Math.abs(dv) > Number(instance.props.ratedVoltage ?? 9) * 1.4;

    return (
      <g>
        <defs>
          <pattern id={`motGrain-${instance.instanceId}`} width="5" height="5" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.6" fill="rgba(255,255,255,0.06)" />
            <circle cx="3.5" cy="3.5" r="0.5" fill="rgba(0,0,0,0.22)" />
          </pattern>
        </defs>

        {/* Thick Outlined Leads */}
        <line x1="0" y1="30" x2="20" y2="30" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
        <line x1="0" y1="30" x2="20" y2="30" stroke="#f97316" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="0" y1="54" x2="20" y2="54" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
        <line x1="0" y1="54" x2="20" y2="54" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />

        {/* Mounting Bracket Ears + Corner Screws */}
        <rect x="44" y="5" width="18" height="74" rx="4" fill="#2c3440" stroke="#0b0e14" strokeWidth="2.2" />
        <circle cx="53" cy="11" r="2.6" fill="#d97706" stroke="#0b0e14" strokeWidth="1.2" />
        <circle cx="53" cy="73" r="2.6" fill="#d97706" stroke="#0b0e14" strokeWidth="1.2" />

        {/* Matte Gunmetal Frame */}
        <circle cx="53" cy="42" r="28" fill={overvolt ? '#7f1d1d' : '#334155'} stroke="#0b0e14" strokeWidth="2.6" />
        <circle cx="53" cy="42" r="28" fill={`url(#motGrain-${instance.instanceId})`} />
        <circle cx="53" cy="42" r="19" fill="#181b20" stroke="#0b0e14" strokeWidth="2" />

        {/* Spinning Notched Flat-Vector Rotor */}
        <g transform="translate(53, 42)">
          <g>
            {spinning && (
              <animateTransform
                attributeName="transform"
                type="rotate"
                from={dv >= 0 ? '0' : '360'}
                to={dv >= 0 ? '360' : '0'}
                dur={`${dur}s`}
                repeatCount="indefinite"
              />
            )}
            <rect x="-3.5" y="-16" width="7" height="32" rx="2" fill="#f97316" stroke="#0b0e14" strokeWidth="1.4" />
            <rect x="-16" y="-3.5" width="32" height="7" rx="2" fill="#eab308" stroke="#0b0e14" strokeWidth="1.4" />
          </g>
          <circle r="5.5" fill="#94a3b8" stroke="#0b0e14" strokeWidth="1.6" />
        </g>

        {/* Micro Screen Badge */}
        <rect x="33" y="69" width="40" height="12" rx="2.5" fill="#11151c" stroke="#0b0e14" strokeWidth="1.4" />
        <text x="53" y="77.5" textAnchor="middle" fill={overvolt ? '#ef4444' : '#eab308'} fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          {spinning ? `${rpm}RPM` : 'FA-130'}
        </text>
      </g>
    );
  },
};
