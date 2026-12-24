import { PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface TvsProps extends Record<string, unknown> {
  breakdownVoltage: number;
}

export const diodeTvsPart: PartDefinition<TvsProps> = {
  id: 'diode-tvs',
  name: 'TVS Diode (SMBJ15A)',
  category: 'passive',
  description: 'Transient Voltage Suppressor clamping ESD/inductive voltage spikes above breakdown.',
  pinoutNote: '2-pin SMB package (Anode, Cathode; band marks Cathode).',
  tags: ['tvs', 'diode', 'esd', 'surge', 'clamp', 'protection'],
  width: 92,
  height: 44,
  defaultProps: { breakdownVoltage: 15 },
  propertySchema: [{ key: 'breakdownVoltage', label: 'Clamp Voltage', type: 'number', unit: 'V', min: 5, max: 60, step: 1 }],
  pins: [
    { id: 'anode', name: 'Anode', shortLabel: 'A', x: 0, y: 22, side: 'left', electricalType: 'passive' },
    { id: 'cathode', name: 'Cathode (Band)', shortLabel: 'K', x: 92, y: 22, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: (props) => ({
    partName: 'TVS Protection Diode (SMBJ Series)',
    partNumber: 'SMBJ15A',
    valueLabel: `${props.breakdownVoltage}V 600W`,
    category: 'Passives',
    approxCostUsd: 0.18,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const revV = (runtime.pinVoltages.cathode ?? 0) - (runtime.pinVoltages.anode ?? 0);
    const vbr = Number(instance.props.breakdownVoltage ?? 15);
    return revV >= vbr
      ? [{ kind: 'voltage_source', id: `tvs_${instance.instanceId}`, posNode: pinNetMap.cathode, negNode: pinNetMap.anode, voltage: vbr, seriesResistance: 1.0, posPinId: 'cathode', negPinId: 'anode' }]
      : [{ kind: 'diode', id: `tvsf_${instance.instanceId}`, anodeNode: pinNetMap.anode, cathodeNode: pinNetMap.cathode, forwardVoltage: 0.8, onResistance: 0.8, anodePinId: 'anode', cathodePinId: 'cathode' }];
  },
  getLiveReading: (runtime, props) => {
    const v = Math.abs((runtime.pinVoltages.cathode ?? 0) - (runtime.pinVoltages.anode ?? 0));
    return { label: `TVS ${formatVoltage(v)} / ${props.breakdownVoltage ?? 15}V`, status: v >= (props.breakdownVoltage ?? 15) ? 'warning' : 'normal' };
  },
  renderSvg: () => (
    <g>
      <line x1={0} y1={22} x2={22} y2={22} stroke="#fb923c" strokeWidth={2.8} />
      <line x1={70} y1={22} x2={92} y2={22} stroke="#fb923c" strokeWidth={2.8} />
      <rect x={22} y={10} width={48} height={24} rx={3} fill="#1e293b" stroke="#0f172a" strokeWidth={2} />
      <rect x={58} y={10} width={7} height={24} fill="#38bdf8" />
      <text x={39} y={25} textAnchor="middle" fill="#f8fafc" fontSize={7} fontWeight={800} fontFamily="JetBrains Mono, monospace">TVS</text>
    </g>
  ),
};
