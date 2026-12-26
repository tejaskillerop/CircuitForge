import { PartDefinition } from '../types';

/**
 * Datasheet Reference: IRF520 MOSFET Driver Module (3-pin signal header + 4 screw terminals)
 * Low-side switching between Load V- (load_neg) and GND. VIN bridged to Load V+ (load_pos).
 */
export const mosfetModulePart: PartDefinition = {
  id: 'mosfet-module',
  name: 'IRF520 MOSFET Module',
  category: 'ic',
  description: 'High-power low-side DC load driver breakout (up to 24V / 5A) with TO-220 IRF520, gate LED & screw terminals.',
  pinoutNote:
    'Datasheet Ref: IRF520 Module (Left: SIG, VCC, GND; Right terminals: VIN+, Power GND, Load V+, Load V-). PWM/HIGH on SIG switches Load V- to GND. Switches crisply above 4V gate drive.',
  tags: ['irf520', 'mosfet', 'module', 'driver', 'pwm', 'switch', 'power'],
  width: 124,
  height: 98,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'sig', name: 'SIG (PWM / Digital Gate Input)', shortLabel: 'SIG', x: 0, y: 24, side: 'left', electricalType: 'pwm' },
    { id: 'vcc', name: 'VCC (Indicator Ref)', shortLabel: 'VCC', x: 0, y: 49, side: 'left', electricalType: 'power', maxVoltage: 5.5, optional: true },
    { id: 'gnd', name: 'GND (Control Ground)', shortLabel: 'GND', x: 0, y: 74, side: 'left', electricalType: 'ground' },
    { id: 'vin', name: 'VIN (+DC Supply 5V–24V)', shortLabel: 'VIN+', x: 124, y: 20, side: 'right', electricalType: 'power', maxVoltage: 24 },
    { id: 'pwr_gnd', name: 'GND (Supply Negative)', shortLabel: 'GND', x: 124, y: 40, side: 'right', electricalType: 'ground' },
    { id: 'load_pos', name: 'V+ (To Load Positive)', shortLabel: 'V+', x: 124, y: 60, side: 'right', electricalType: 'power' },
    { id: 'load_neg', name: 'V- (To Load Negative / Switched Drain)', shortLabel: 'V-', x: 124, y: 80, side: 'right', electricalType: 'output' },
  ],
  bomSpec: () => ({
    partName: 'IRF520 MOSFET Driver Breakout Module',
    partNumber: 'HCMODU0083-IRF520',
    valueLabel: '24V / 5A PWM Driver',
    category: 'Drivers & ICs',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const gnd = runtime.pinVoltages.gnd ?? 0;
    const vgs = (runtime.pinVoltages.sig ?? 0) - gnd;
    const rds = vgs >= 4.0 ? 0.3 : vgs >= 3.0 ? 2.5 : 10_000_000;
    return [
      // Supply GND <-> control GND common reference & VIN+ <-> V+ direct PCB trace
      { kind: 'resistor', id: `mf_gnd_${instance.instanceId}`, nodeA: pinNetMap.gnd, nodeB: pinNetMap.pwr_gnd, resistance: 0.01, pinAId: 'gnd', pinBId: 'pwr_gnd' },
      { kind: 'resistor', id: `mf_vp_${instance.instanceId}`, nodeA: pinNetMap.vin, nodeB: pinNetMap.load_pos, resistance: 0.01, pinAId: 'vin', pinBId: 'load_pos' },
      // Gate pull-down resistor (10k)
      { kind: 'resistor', id: `mf_gs_${instance.instanceId}`, nodeA: pinNetMap.sig, nodeB: pinNetMap.gnd, resistance: 10_000, pinAId: 'sig', pinBId: 'gnd' },
      // Switched drain V- <-> GND
      { kind: 'resistor', id: `mf_ds_${instance.instanceId}`, nodeA: pinNetMap.load_neg, nodeB: pinNetMap.gnd, resistance: rds, pinAId: 'load_neg', pinBId: 'gnd' },
    ];
  },
  getLiveReading: (runtime) => {
    const vgs = (runtime.pinVoltages.sig ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vgs >= 4.0 ? `ON (Vgs ${vgs.toFixed(1)}V)` : vgs >= 3.0 ? `PARTIAL (${vgs.toFixed(1)}V)` : 'OFF (CUTOFF)',
      status: vgs >= 3.0 && vgs < 4.0 ? 'warning' : 'normal',
    };
  },
  renderSvg: ({ isRunning, runtime }) => {
    const vgs = (runtime.pinVoltages.sig ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const on = isRunning && vgs >= 3.0;
    return (
      <g>
        <rect x={8} y={8} width={108} height={82} rx={4} fill="#991b1b" stroke="#0b0e14" strokeWidth={2.4} />
        {/* Upright Silver-Tab TO-220 IRF520 MOSFET */}
        <rect x={40} y={14} width={34} height={16} rx={1.5} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1.6} />
        <circle cx={57} cy={21} r={3.5} fill="#1e293b" />
        <rect x={40} y={29} width={34} height={26} rx={1.5} fill="#181b20" stroke="#0b0e14" strokeWidth={1.8} />
        <text x={57} y={45} textAnchor="middle" fill="#f8fafc" fontSize={6.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">IRF520</text>
        {/* Gate Activity LED */}
        <circle cx={24} cy={30} r={3.8} fill={on ? '#ef4444' : '#334155'} stroke="#0b0e14" strokeWidth={1} />
        {/* Green Screw Terminal Blocks on Right */}
        <rect x={92} y={14} width={22} height={32} rx={2} fill="#15803d" stroke="#0b0e14" strokeWidth={1.6} />
        <rect x={92} y={52} width={22} height={34} rx={2} fill="#15803d" stroke="#0b0e14" strokeWidth={1.6} />
        <text x={55} y={76} textAnchor="middle" fill="#fed7aa" fontSize={5.8} fontWeight={800} fontFamily="JetBrains Mono, monospace">MOSFET DRV</text>
      </g>
    );
  },
};
