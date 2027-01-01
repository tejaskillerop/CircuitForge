import { Diagnostic, PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export interface BuzzerProps extends Record<string, unknown> {
  resistance: number;
}

export const buzzerPart: PartDefinition<BuzzerProps> = {
  id: 'buzzer',
  name: 'Piezo Buzzer',
  category: 'output',
  description: 'Polarized 12mm active piezo buzzer that sounds when powered above ~2V.',
  pinoutNote: 'TMB12A05 active piezo transducer: top (+) ring & longer lead = Positive; shorter lead = Negative (-).',
  tags: ['buzzer', 'piezo', 'sound', 'speaker', 'output'],
  model3d: { kind: 'buzzer' },
  width: 70,
  height: 70,
  defaultProps: {
    resistance: 150,
  },
  propertySchema: [
    {
      key: 'resistance',
      label: 'Impedance',
      type: 'number',
      unit: 'Ω',
      min: 50,
      max: 1000,
      step: 10,
    },
  ],
  pins: [
    {
      id: 'pos',
      name: 'Positive (+)',
      shortLabel: '+',
      x: 20,
      y: 70,
      side: 'bottom',
      electricalType: 'passive',
      maxVoltage: 12,
      maxCurrentMa: 60,
    },
    {
      id: 'neg',
      name: 'Negative (-)',
      shortLabel: '-',
      x: 50,
      y: 70,
      side: 'bottom',
      electricalType: 'passive',
    },
  ],
  bomSpec: () => ({
    partName: '5V Active Piezo Buzzer',
    partNumber: 'TMB12A05',
    valueLabel: '3–12V DC',
    category: 'Output',
    approxCostUsd: 0.75,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    {
      kind: 'resistor',
      id: `buz_${instance.instanceId}`,
      nodeA: pinNetMap.pos,
      nodeB: pinNetMap.neg,
      resistance: Math.max(50, Number(instance.props.resistance ?? 150)),
      pinAId: 'pos',
      pinBId: 'neg',
    },
  ],
  getLiveReading: (runtime) => {
    const dv = Math.abs((runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0));
    const i = Math.abs(runtime.pinCurrents.pos ?? 0);
    const active = dv >= 2;
    return {
      label: `${active ? 'BEEP ' : ''}${formatVoltage(dv)} • ${formatCurrent(i)}`,
      status: dv > 12 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const dv = (runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0);
      if (dv > 12) {
        diagnostics.push({
          id: `buz_ov_${instance.instanceId}`,
          severity: 'warning',
          title: 'Buzzer Voltage High',
          message: `Buzzer receives ${formatVoltage(dv)}, above its 12V rating.`,
          fixHint: 'Use a 5V–9V supply or add a series resistor.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'pos' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const dv = Math.abs((runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0));
    const sounding = isRunning && dv >= 2;
    return (
      <g>
        {/* Longer (+) and Shorter (-) Leads */}
        <line x1="20" y1="48" x2="20" y2="70" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
        <line x1="20" y1="48" x2="20" y2="70" stroke="#fb923c" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="50" y1="52" x2="50" y2="70" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
        <line x1="50" y1="52" x2="50" y2="70" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />

        {/* Matte Charcoal Cylindrical Acoustic Drum */}
        <circle cx="35" cy="30" r="24" fill="#181b20" stroke="#0b0e14" strokeWidth="2.4" />
        <circle cx="35" cy="30" r="19" fill="#272c35" stroke="#334155" strokeWidth="1" />
        <circle cx="35" cy="30" r="9.5" fill="#090d16" stroke="#0b0e14" strokeWidth="1.4" />
        <circle cx="35" cy="30" r="4.5" fill={sounding ? '#ff7a3d' : '#d97706'} />
        {sounding && (
          <g fill="none" stroke="#ff7a3d" strokeWidth="2" strokeLinecap="round">
            <path d="M 55 18 A 14 14 0 0 1 55 42">
              <animate attributeName="opacity" values="0.2;1;0.2" dur="0.5s" repeatCount="indefinite" />
            </path>
            <path d="M 61 13 A 20 20 0 0 1 61 47">
              <animate attributeName="opacity" values="1;0.2;1" dur="0.5s" repeatCount="indefinite" />
            </path>
          </g>
        )}
        <text x="19" y="21" textAnchor="middle" fontSize="8" fontWeight="900" fill="#fb923c">+</text>
        <text x="14" y="64" fontSize="8.5" fontWeight="800" fill="#fb923c">+</text>
        <text x="53" y="64" fontSize="8.5" fontWeight="800" fill="#94a3b8">−</text>
        <title>Buzzer {instance.instanceId}</title>
      </g>
    );
  },
};
