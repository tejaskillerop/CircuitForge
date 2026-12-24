import { Diagnostic, PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export interface DiodeProps extends Record<string, unknown> {
  forwardVoltage: number;
}

export const diodePart: PartDefinition<DiodeProps> = {
  id: 'diode',
  name: 'Diode (1N4007)',
  category: 'passive',
  description: 'DO-41 axial rectifier diode allowing current from Anode (A) to Cathode (K) with ~0.7V drop.',
  pinoutNote: 'JEDEC DO-41 axial package: silver stripe marks Pin 2 Cathode (-); unmarked dark end is Pin 1 Anode (+).',
  tags: ['diode', 'rectifier', '1n4007', 'flyback', 'protection'],
  width: 90,
  height: 40,
  defaultProps: {
    forwardVoltage: 0.7,
  },
  propertySchema: [
    {
      key: 'forwardVoltage',
      label: 'Forward Drop (Vf)',
      type: 'number',
      unit: 'V',
      min: 0.2,
      max: 1.5,
      step: 0.1,
    },
  ],
  pins: [
    {
      id: 'anode',
      name: 'Anode (+)',
      shortLabel: 'A',
      x: 0,
      y: 20,
      side: 'left',
      electricalType: 'passive',
      maxCurrentMa: 1000,
    },
    {
      id: 'cathode',
      name: 'Cathode (-)',
      shortLabel: 'K',
      x: 90,
      y: 20,
      side: 'right',
      electricalType: 'passive',
    },
  ],
  bomSpec: () => ({
    partName: '1N4007 Rectifier Diode (DO-41)',
    partNumber: '1N4007',
    valueLabel: '1A / 1000V / 0.7V Vf',
    category: 'Passive',
    approxCostUsd: 0.08,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    {
      kind: 'diode',
      id: `d_${instance.instanceId}`,
      anodeNode: pinNetMap.anode,
      cathodeNode: pinNetMap.cathode,
      forwardVoltage: Number(instance.props.forwardVoltage ?? 0.7),
      onResistance: 0.5,
      anodePinId: 'anode',
      cathodePinId: 'cathode',
    },
  ],
  getLiveReading: (runtime) => {
    const i = Math.max(0, -(runtime.pinCurrents.anode ?? 0));
    const vd = (runtime.pinVoltages.anode ?? 0) - (runtime.pinVoltages.cathode ?? 0);
    return {
      label: `${formatCurrent(i)} • ${formatVoltage(vd)}`,
      status: i > 1.0 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const i = Math.max(0, -(runtime.pinCurrents.anode ?? 0));
      if (i > 1.0) {
        diagnostics.push({
          id: `diode_oc_${instance.instanceId}`,
          severity: 'error',
          title: 'Diode Overcurrent!',
          message: `Current through diode (${formatCurrent(i)}) exceeds the 1A rating of a 1N4007.`,
          fixHint: 'Add a series resistor or limit the load current.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'anode' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance }) => (
    <g>
      <line x1="0" y1="20" x2="22" y2="20" stroke="#cbd5e1" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="68" y1="20" x2="90" y2="20" stroke="#cbd5e1" strokeWidth="3.2" strokeLinecap="round" />
      <rect x="20" y="9" width="50" height="22" rx="6" fill="#18181b" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
      {/* Silver cathode band */}
      <rect x="57" y="9" width="8" height="22" rx="2" fill="#e2e8f0" />
      <rect x="23" y="11" width="44" height="4" rx="2" fill="rgba(255,255,255,0.22)" />
      <text x="38" y="24" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="JetBrains Mono, monospace">
        {instance.props.forwardVoltage}V
      </text>
    </g>
  ),
};
