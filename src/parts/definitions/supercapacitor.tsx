import { Diagnostic, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

/**
 * Datasheet Reference: Eaton KR-5R5H105-R 5.5V 1.0F Coin Radial Supercapacitor (EDLC)
 */
export interface SupercapacitorProps extends Record<string, unknown> {
  capacitanceF: number;
  ratedVoltage: number;
}

export const supercapacitorPart: PartDefinition<SupercapacitorProps> = {
  id: 'supercapacitor',
  name: 'Supercapacitor (5.5V 1F)',
  category: 'passive',
  description: 'High-capacity coin-cell electric double-layer capacitor (EDLC) for backup power and surge smoothing.',
  pinoutNote:
    'Datasheet Ref: Eaton KR 5.5V coin EDLC (2 polarized radial pins: longer (+) positive anode, shorter (-) negative cathode marked by stripe). Never exceed 5.5V!',
  tags: ['supercapacitor', 'edlc', '1f', '5.5v', 'capacitor', 'backup', 'passive'],
  width: 78,
  height: 76,
  defaultProps: { capacitanceF: 1.0, ratedVoltage: 5.5 },
  propertySchema: [
    { key: 'capacitanceF', label: 'Capacitance', type: 'number', unit: 'F', min: 0.1, max: 10, step: 0.1 },
    { key: 'ratedVoltage', label: 'Max Voltage', type: 'number', unit: 'V', min: 2.7, max: 5.5, step: 0.1 },
  ],
  pins: [
    { id: 'pos', name: 'Anode (+) Longer Lead', shortLabel: '+', x: 24, y: 76, side: 'bottom', electricalType: 'passive', maxVoltage: 5.5 },
    { id: 'neg', name: 'Cathode (-) Striped Side', shortLabel: '-', x: 54, y: 76, side: 'bottom', electricalType: 'passive' },
  ],
  bomSpec: (p) => ({
    partName: `Coin Supercapacitor ${p.capacitanceF}F ${p.ratedVoltage}V`,
    partNumber: 'KR-5R5H105-R',
    valueLabel: `${p.capacitanceF}F / ${p.ratedVoltage}V`,
    category: 'Passive',
    approxCostUsd: 1.75,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `scap_${instance.instanceId}`, nodeA: pinNetMap.pos, nodeB: pinNetMap.neg, resistance: 2_500_000, pinAId: 'pos', pinBId: 'neg' },
  ],
  getLiveReading: (runtime, props) => {
    const dv = (runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0);
    return {
      label: `${props.capacitanceF}F • ${formatVoltage(dv)}`,
      status: dv > Number(props.ratedVoltage ?? 5.5) || dv < -0.5 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const dv = (runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0);
      const maxV = Number(instance.props.ratedVoltage ?? 5.5);
      if (dv < -0.5) {
        diagnostics.push({
          id: `scap_rev_${instance.instanceId}`,
          severity: 'error',
          title: 'Supercapacitor Polarity Reversed!',
          message: `Reversed by ${formatVoltage(Math.abs(dv))} — EDLC cells must keep + higher than -.`,
          fixHint: 'Swap + and - leads.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'pos' }],
          wireIds: [],
        });
      } else if (dv > maxV) {
        diagnostics.push({
          id: `scap_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'Supercapacitor Over-Voltage!',
          message: `Applied ${formatVoltage(dv)} exceeds its ${maxV}V EDLC breakdown ceiling.`,
          fixHint: 'Use a 5V regulator or stack balancing diodes.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'pos' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance }) => (
    <g>
      <line x1={24} y1={50} x2={24} y2={76} stroke="#0b0e14" strokeWidth={5.2} strokeLinecap="round" />
      <line x1={24} y1={50} x2={24} y2={76} stroke="#fb923c" strokeWidth={2.4} strokeLinecap="round" />
      <line x1={54} y1={53} x2={54} y2={76} stroke="#0b0e14" strokeWidth={5.2} strokeLinecap="round" />
      <line x1={54} y1={53} x2={54} y2={76} stroke="#94a3b8" strokeWidth={2.4} strokeLinecap="round" />
      {/* Flat Coin-Can Steel Jacket + Gold Negative Polarity Band */}
      <rect x={10} y={10} width={58} height={44} rx={12} fill="#181b20" stroke="#0b0e14" strokeWidth={2.4} />
      <rect x={48} y={12} width={16} height={40} rx={4} fill="#eab308" stroke="#0b0e14" strokeWidth={1.3} />
      <text x={56} y={35} textAnchor="middle" fill="#0f172a" fontSize={11} fontWeight={900}>−</text>
      <text x={28} y={30} textAnchor="middle" fill="#f8fafc" fontSize={7.8} fontWeight={800} fontFamily="JetBrains Mono, monospace">
        {instance.props.capacitanceF}F
      </text>
      <text x={28} y={41} textAnchor="middle" fill="#5eead4" fontSize={6.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
        {instance.props.ratedVoltage}V
      </text>
      <text x={18} y={67} fill="#fb923c" fontSize={8.5} fontWeight={900}>+</text>
    </g>
  ),
};
