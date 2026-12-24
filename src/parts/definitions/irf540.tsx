import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export const irf540Part: PartDefinition = {
  id: 'irf540',
  name: 'IRF540N Power MOSFET',
  category: 'ic',
  description: 'N-Channel enhancement power MOSFET (TO-220, 100V / 33A, Rds(on)=44mΩ) for high-power motors & strips.',
  pinoutNote:
    'Infineon / Vishay IRF540N TO-220AB front view (left-to-right): 1 = Gate (G), 2 = Drain (D, also metal heatsink tab), 3 = Source (S). Note: Standard IRF540N needs Vgs >= 4–5V for solid conduction; 3.3V MCUs may partially turn on (use IRLZ44N logic-level MOSFET or gate driver on 3.3V).',
  tags: ['irf540', 'mosfet', 'n-channel', 'fet', 'power switch', 'to-220'],
  width: 90,
  height: 85,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'gate', name: 'Pin 1: Gate (G)', shortLabel: 'G', x: 25, y: 85, side: 'bottom', electricalType: 'digital' },
    { id: 'drain', name: 'Pin 2: Drain (D)', shortLabel: 'D', x: 45, y: 85, side: 'bottom', electricalType: 'passive', maxCurrentMa: 33000 },
    { id: 'source', name: 'Pin 3: Source (S)', shortLabel: 'S', x: 65, y: 85, side: 'bottom', electricalType: 'passive' },
  ],
  bomSpec: () => ({
    partName: 'IRF540N Power N-MOSFET (TO-220)',
    partNumber: 'IRF540NPBF',
    valueLabel: '100V / 33A / 44mΩ',
    category: 'Drivers & ICs',
    approxCostUsd: 0.9,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vgs = (runtime.pinVoltages.gate ?? 0) - (runtime.pinVoltages.source ?? 0);
    const rds = vgs >= 4.0 ? 0.05 : vgs >= 3.0 ? 2.5 : 1_000_000_000;
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `mos_g_${instance.instanceId}`, nodeA: pinNetMap.gate, nodeB: pinNetMap.source, resistance: 10_000_000, pinAId: 'gate', pinBId: 'source' },
      { kind: 'resistor', id: `mos_ds_${instance.instanceId}`, nodeA: pinNetMap.drain, nodeB: pinNetMap.source, resistance: rds, pinAId: 'drain', pinBId: 'source' },
    ];
    return elements;
  },
  getLiveReading: (runtime) => {
    const vgs = (runtime.pinVoltages.gate ?? 0) - (runtime.pinVoltages.source ?? 0);
    const id = Math.abs(runtime.pinCurrents.drain ?? 0);
    return {
      label: vgs >= 3.0 ? `ON (Vgs ${formatVoltage(vgs)}) • ${formatCurrent(id)}` : `OFF (Vgs ${formatVoltage(vgs)})`,
      status: vgs >= 2.2 && vgs < 4.0 ? 'warning' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const vgs = (runtime.pinVoltages.gate ?? 0) - (runtime.pinVoltages.source ?? 0);
      if (vgs >= 2.2 && vgs < 4.0) {
        diagnostics.push({
          id: `mos_vgs_${instance.instanceId}`,
          severity: 'warning',
          title: 'IRF540N Gate Drive Below Full Saturation',
          message: `Vgs is ${formatVoltage(vgs)}; standard IRF540N needs 4.5V–10V Gate drive to reach its low 44 mΩ Rds(on) and avoid heating.`,
          fixHint: 'Drive Gate with 5V+ (or use a logic-level IRLZ44N MOSFET for 3.3V MCUs).',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'gate' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ runtime, isRunning }) => {
    const vgs = (runtime.pinVoltages.gate ?? 0) - (runtime.pinVoltages.source ?? 0);
    const on = isRunning && vgs >= 3.0;
    return (
      <g>
        <line x1="25" y1="62" x2="25" y2="85" stroke="#ff7a3d" strokeWidth="3" strokeLinecap="round" />
        <line x1="45" y1="62" x2="45" y2="85" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
        <line x1="65" y1="62" x2="65" y2="85" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
        <rect x="20" y="6" width="50" height="24" rx="4" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.1" />
        <circle cx="45" cy="17" r="5" fill="#334155" />
        <rect x="18" y="26" width="54" height="38" rx="5" fill="#18181b" stroke={on ? '#ff7a3d' : 'rgba(255,255,255,0.4)'} strokeWidth="1.2" />
        <text x="45" y="45" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">IRF540N</text>
        <text x="45" y="56" textAnchor="middle" fill={on ? '#fb923c' : '#94a3b8'} fontSize="6.5" fontFamily="JetBrains Mono, monospace">100V 33A</text>
        <text x="25" y="77" textAnchor="middle" fill="#fb923c" fontSize="6" fontWeight="700">1:G</text>
        <text x="45" y="77" textAnchor="middle" fill="#e2e8f0" fontSize="6" fontWeight="700">2:D</text>
        <text x="65" y="77" textAnchor="middle" fill="#2dd4bf" fontSize="6" fontWeight="700">3:S</text>
      </g>
    );
  },
};
