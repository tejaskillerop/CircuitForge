import { Diagnostic, PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export interface NpnTransistorProps extends Record<string, unknown> {
  beta: number;
}

export const npnTransistorPart: PartDefinition<NpnTransistorProps> = {
  id: 'npn-transistor',
  name: 'NPN Transistor',
  category: 'ic',
  description: 'PN2222A NPN BJT switch/amplifier in TO-92 package — small base current controls larger collector-emitter current.',
  pinoutNote:
    'ON Semi / Fairchild PN2222A TO-92 front flat-face pinout: 1 = Emitter (E), 2 = Base (B), 3 = Collector (C). Note: European BC547 TO-92 and metal-can TO-18 2N2222 reverse Collector and Emitter.',
  tags: ['transistor', 'npn', '2n2222', 'pn2222a', 'to-92', 'bjt', 'switch', 'driver'],
  width: 70,
  height: 70,
  defaultProps: {
    beta: 100,
  },
  propertySchema: [
    {
      key: 'beta',
      label: 'Current Gain (β / hFE)',
      type: 'number',
      min: 20,
      max: 400,
      step: 10,
    },
  ],
  pins: [
    {
      id: 'emitter',
      name: 'Pin 1: Emitter (E)',
      shortLabel: 'E',
      x: 20,
      y: 70,
      side: 'bottom',
      electricalType: 'passive',
    },
    {
      id: 'base',
      name: 'Pin 2: Base (B)',
      shortLabel: 'B',
      x: 35,
      y: 70,
      side: 'bottom',
      electricalType: 'passive',
      maxCurrentMa: 50,
    },
    {
      id: 'collector',
      name: 'Pin 3: Collector (C)',
      shortLabel: 'C',
      x: 50,
      y: 70,
      side: 'bottom',
      electricalType: 'passive',
      maxCurrentMa: 600,
    },
  ],
  bomSpec: () => ({
    partName: 'PN2222A NPN Transistor',
    partNumber: 'PN2222ABU (TO-92)',
    valueLabel: '40V / 600mA (E-B-C)',
    category: 'Drivers & ICs',
    approxCostUsd: 0.15,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    {
      kind: 'npn_transistor',
      id: `npn_${instance.instanceId}`,
      baseNode: pinNetMap.base,
      collectorNode: pinNetMap.collector,
      emitterNode: pinNetMap.emitter,
      beta: Number(instance.props.beta ?? 100),
      vbeOn: 0.7,
      basePinId: 'base',
      collectorPinId: 'collector',
      emitterPinId: 'emitter',
    },
  ],
  getLiveReading: (runtime) => {
    const ic = Math.max(0, -(runtime.pinCurrents.collector ?? 0));
    const ib = Math.max(0, -(runtime.pinCurrents.base ?? 0));
    return {
      label: ib > 0.00005 ? `ON • Ic ${formatCurrent(ic)}` : 'CUTOFF (OFF)',
      status: ib > 0.05 || ic > 0.6 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const ibMa = Math.max(0, -(runtime.pinCurrents.base ?? 0)) * 1000;
      const icMa = Math.max(0, -(runtime.pinCurrents.collector ?? 0)) * 1000;
      if (ibMa > 40) {
        diagnostics.push({
          id: `npn_base_oc_${instance.instanceId}`,
          severity: 'error',
          title: 'Transistor Base Needs a Resistor!',
          message: `Base current is ${ibMa.toFixed(1)} mA because the Base-Emitter junction acts like a 0.7V diode.`,
          fixHint: 'Put a 1kΩ resistor in series with Pin 2 (Base) to safely limit base current.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'base' }],
          wireIds: [],
        });
      }
      if (icMa > 600) {
        diagnostics.push({
          id: `npn_ic_oc_${instance.instanceId}`,
          severity: 'error',
          title: 'Transistor Collector Overcurrent!',
          message: `Collector current (${icMa.toFixed(0)} mA) exceeds PN2222A's 600 mA rating.`,
          fixHint: 'Use a higher-current MOSFET or L293D driver for heavy loads.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'collector' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ runtime, isRunning }) => {
    const ic = Math.max(0, -(runtime.pinCurrents.collector ?? 0));
    const conducting = isRunning && ic > 0.0005;
    return (
      <g>
        <line x1="20" y1="45" x2="20" y2="70" stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="35" y1="45" x2="35" y2="70" stroke="#ff7a3d" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="50" y1="45" x2="50" y2="70" stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" />
        <path
          d="M 15 44 L 15 26 A 20 20 0 0 1 55 26 L 55 44 Z"
          fill="#18181b"
          stroke={conducting ? '#ff7a3d' : 'rgba(255,255,255,0.45)'}
          strokeWidth="1.3"
        />
        <rect x="20" y="34" width="30" height="5" rx="2" fill="rgba(255,255,255,0.16)" />
        <text x="35" y="29" textAnchor="middle" fill="#e2e8f0" fontSize="7.4" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          PN2222A
        </text>
        <text x="20" y="61" textAnchor="middle" fill="#5eead4" fontSize="7.5" fontWeight="700">1 E</text>
        <text x="35" y="61" textAnchor="middle" fill="#ff7a3d" fontSize="7.5" fontWeight="700">2 B</text>
        <text x="50" y="61" textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontWeight="700">3 C</text>
      </g>
    );
  },
};
