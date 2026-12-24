import { PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export interface ZenerProps extends Record<string, unknown> {
  zenerVoltage: number;
}

export const diodeZenerPart: PartDefinition<ZenerProps> = {
  id: 'diode-zener',
  name: 'Zener Diode (5.1V)',
  category: 'passive',
  description: '1N4733A Zener voltage-reference diode (conducts reverse breakdown at Vz when reverse-biased).',
  pinoutNote: '2-pin DO-41 glass/epoxy package: black band marks Cathode (-).',
  tags: ['diode', 'zener', '1n4733a', '5.1v', 'regulator', 'reference'],
  width: 92,
  height: 44,
  defaultProps: { zenerVoltage: 5.1 },
  propertySchema: [{ key: 'zenerVoltage', label: 'Zener Voltage (Vz)', type: 'number', unit: 'V', min: 2.4, max: 33, step: 0.1 }],
  pins: [
    { id: 'anode', name: 'Anode (+)', shortLabel: 'A', x: 0, y: 22, side: 'left', electricalType: 'passive' },
    { id: 'cathode', name: 'Cathode (-)', shortLabel: 'K', x: 92, y: 22, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: (props) => ({
    partName: '1N4733A Zener Diode (1W)',
    partNumber: '1N4733A',
    valueLabel: `${props.zenerVoltage}V / 1W`,
    category: 'Passives',
    approxCostUsd: 0.08,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vz = Number(instance.props.zenerVoltage ?? 5.1);
    const revV = (runtime.pinVoltages.cathode ?? 0) - (runtime.pinVoltages.anode ?? 0);
    if (revV >= vz - 0.1) {
      return [
        { kind: 'voltage_source', id: `zener_br_${instance.instanceId}`, posNode: pinNetMap.cathode, negNode: pinNetMap.anode, voltage: vz, seriesResistance: 4, posPinId: 'cathode', negPinId: 'anode' },
      ];
    }
    return [
      { kind: 'diode', id: `zener_${instance.instanceId}`, anodeNode: pinNetMap.anode, cathodeNode: pinNetMap.cathode, forwardVoltage: 0.7, onResistance: 1.0, anodePinId: 'anode', cathodePinId: 'cathode' },
    ];
  },
  getLiveReading: (runtime, props) => {
    const vk = (runtime.pinVoltages.cathode ?? 0) - (runtime.pinVoltages.anode ?? 0);
    return { label: `Vz ${props.zenerVoltage ?? 5.1}V (${formatVoltage(vk)}) • ${formatCurrent(Math.abs(runtime.pinCurrents.cathode ?? 0))}`, status: 'normal' };
  },
  renderSvg: ({ instance }) => (
    <g>
      <line x1={0} y1={22} x2={22} y2={22} stroke="#fb923c" strokeWidth={2.8} />
      <line x1={70} y1={22} x2={92} y2={22} stroke="#fb923c" strokeWidth={2.8} />
      <rect x={22} y={12} width={48} height={20} rx={4} fill="#dc2626" stroke="#0f172a" strokeWidth={2} />
      <rect x={58} y={12} width={7} height={20} fill="#0f172a" />
      <text x={39} y={25} textAnchor="middle" fill="#fff" fontSize={6.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">{String(instance.props.zenerVoltage ?? 5.1)}V</text>
    </g>
  ),
};
