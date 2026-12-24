import { Diagnostic, PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export interface FuseProps extends Record<string, unknown> {
  ratingAmps: number;
}

export const fusePart: PartDefinition<FuseProps> = {
  id: 'fuse',
  name: 'Glass Fuse (500mA)',
  category: 'passive',
  description: 'Overcurrent protection fuse — blows open if current exceeds rating.',
  pinoutNote: '2-pin non-polarized 5×20mm glass fuse.',
  tags: ['fuse', 'protection', 'overcurrent', 'safety', 'passive'],
  width: 96,
  height: 46,
  defaultProps: { ratingAmps: 0.5 },
  propertySchema: [{ key: 'ratingAmps', label: 'Current Rating', type: 'number', unit: 'A', min: 0.05, max: 30, step: 0.1 }],
  pins: [
    { id: 'a', name: 'End A', shortLabel: 'A', x: 0, y: 23, side: 'left', electricalType: 'passive' },
    { id: 'b', name: 'End B', shortLabel: 'B', x: 96, y: 23, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: (props) => ({
    partName: '5×20mm Fast-Blow Glass Fuse',
    partNumber: 'FUSE-5X20',
    valueLabel: `${props.ratingAmps} A / 250V`,
    category: 'Passives',
    approxCostUsd: 0.2,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const i = Math.abs(runtime.pinCurrents.a ?? 0);
    const blown = i > Number(instance.props.ratingAmps ?? 0.5);
    return [{ kind: 'resistor', id: `fuse_${instance.instanceId}`, nodeA: pinNetMap.a, nodeB: pinNetMap.b, resistance: blown ? 1e8 : 0.05, pinAId: 'a', pinBId: 'b' }];
  },
  getLiveReading: (runtime, props) => {
    const i = Math.abs(runtime.pinCurrents.a ?? 0);
    const blown = i > (props.ratingAmps ?? 0.5);
    return { label: blown ? 'BLOWN OPEN!' : `${formatCurrent(i)} / ${props.ratingAmps ?? 0.5}A`, status: blown ? 'danger' : 'normal', burnedOut: blown };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const i = Math.abs(runtime.pinCurrents.a ?? 0);
      const rating = Number(instance.props.ratingAmps ?? 0.5);
      if (i <= rating) return [];
      const diag: Diagnostic = {
        id: `fuse_blown_${instance.instanceId}`,
        severity: 'error',
        title: 'Fuse Blown (Overcurrent)',
        message: `Current (${formatCurrent(i)}) exceeded the ${rating}A fuse rating.`,
        fixHint: 'Fix the downstream short/overload or increase the fuse rating if intentional.',
        partInstanceIds: [instance.instanceId],
        pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'a' }],
        wireIds: [],
      };
      return [diag];
    },
  ],
  renderSvg: ({ instance, runtime }) => {
    const blown = Math.abs(runtime.pinCurrents.a ?? 0) > Number(instance.props.ratingAmps ?? 0.5);
    return (
      <g>
        <line x1={0} y1={23} x2={16} y2={23} stroke="#fb923c" strokeWidth={2.8} />
        <line x1={80} y1={23} x2={96} y2={23} stroke="#fb923c" strokeWidth={2.8} />
        <rect x={16} y={11} width={14} height={24} rx={3} fill="#94a3b8" stroke="#0f172a" strokeWidth={2} />
        <rect x={66} y={11} width={14} height={24} rx={3} fill="#94a3b8" stroke="#0f172a" strokeWidth={2} />
        <rect x={30} y={13} width={36} height={20} fill={blown ? 'rgba(239,68,68,0.28)' : 'rgba(226,232,240,0.22)'} stroke="#0f172a" strokeWidth={1.8} />
        {!blown && <line x1={30} y1={23} x2={66} y2={23} stroke="#facc15" strokeWidth={1.8} />}
        {blown && <path d="M 32 23 L 43 17 M 54 28 L 64 23" stroke="#ef4444" strokeWidth={2} />}
      </g>
    );
  },
};
