import { Diagnostic, PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export interface RelayProps extends Record<string, unknown> {
  coilVoltage: number;
}

export const relayPart: PartDefinition<RelayProps> = {
  id: 'relay',
  name: 'SPDT Relay (5V)',
  category: 'ic',
  description: 'Songle SRD-05VDC-SL-C electromagnetic 5-pin SPDT relay — isolates high-power loads with a 5V coil.',
  pinoutNote:
    'Songle SRD-05VDC-SL-C 5-pin bottom footprint: Coil pins A1 & A2 flank Center Common (COM); opposite corners are Normally Open (NO) and Normally Closed (NC). Coil resistance ≈ 70Ω (~71 mA at 5V).',
  tags: ['relay', 'spdt', 'srd-05vdc', 'coil', 'switch', 'isolation'],
  width: 110,
  height: 90,
  defaultProps: {
    coilVoltage: 5,
  },
  propertySchema: [
    {
      key: 'coilVoltage',
      label: 'Rated Coil Voltage',
      type: 'select',
      options: [
        { label: '5V DC (SRD-05VDC)', value: 5 },
        { label: '12V DC (SRD-12VDC)', value: 12 },
      ],
    },
  ],
  pins: [
    { id: 'coil1', name: 'Pin 1: Coil A1 (+)', shortLabel: 'C+', x: 0, y: 20, side: 'left', electricalType: 'passive', isInductiveLoad: true, maxCurrentMa: 100 },
    { id: 'coil2', name: 'Pin 2: Coil A2 (-)', shortLabel: 'C-', x: 0, y: 70, side: 'left', electricalType: 'passive', isInductiveLoad: true },
    { id: 'no', name: 'Pin 4: Normally Open (NO)', shortLabel: 'NO', x: 110, y: 20, side: 'right', electricalType: 'passive' },
    { id: 'com', name: 'Pin 3: Common (COM)', shortLabel: 'COM', x: 110, y: 45, side: 'right', electricalType: 'passive' },
    { id: 'nc', name: 'Pin 5: Normally Closed (NC)', shortLabel: 'NC', x: 110, y: 70, side: 'right', electricalType: 'passive', optional: true },
  ],
  bomSpec: (props) => ({
    partName: `SPDT Sugar-Cube Relay (${props.coilVoltage}V Coil)`,
    partNumber: props.coilVoltage === 12 ? 'SRD-12VDC-SL-C' : 'SRD-05VDC-SL-C',
    valueLabel: `${props.coilVoltage}V / 10A 250VAC`,
    category: 'Drivers & ICs',
    approxCostUsd: 0.9,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const rated = Number(instance.props.coilVoltage ?? 5);
    const coilR = rated === 12 ? 400 : 70;
    const vCoil = Math.abs((runtime.pinVoltages.coil1 ?? 0) - (runtime.pinVoltages.coil2 ?? 0));
    const energized = vCoil >= rated * 0.72;
    return [
      {
        kind: 'resistor',
        id: `rel_coil_${instance.instanceId}`,
        nodeA: pinNetMap.coil1,
        nodeB: pinNetMap.coil2,
        resistance: coilR,
        pinAId: 'coil1',
        pinBId: 'coil2',
      },
      {
        kind: 'resistor',
        id: `rel_no_${instance.instanceId}`,
        nodeA: pinNetMap.com,
        nodeB: pinNetMap.no,
        resistance: energized ? 0.05 : 1_000_000_000,
        pinAId: 'com',
        pinBId: 'no',
      },
      {
        kind: 'resistor',
        id: `rel_nc_${instance.instanceId}`,
        nodeA: pinNetMap.com,
        nodeB: pinNetMap.nc,
        resistance: energized ? 1_000_000_000 : 0.05,
        pinAId: 'com',
        pinBId: 'nc',
      },
    ];
  },
  getLiveReading: (runtime, props) => {
    const rated = Number(props.coilVoltage ?? 5);
    const vCoil = Math.abs((runtime.pinVoltages.coil1 ?? 0) - (runtime.pinVoltages.coil2 ?? 0));
    const iCoil = Math.abs(runtime.pinCurrents.coil1 ?? 0);
    const energized = vCoil >= rated * 0.72;
    return {
      label: energized ? `ENERGIZED (NO) • ${formatCurrent(iCoil)}` : `IDLE (NC) • ${formatCurrent(iCoil)}`,
      status: 'normal',
    };
  },
  checkerRules: [
    ({ instance, allParts, allWires, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const rated = Number(instance.props.coilVoltage ?? 5);
      const vCoil = Math.abs((runtime.pinVoltages.coil1 ?? 0) - (runtime.pinVoltages.coil2 ?? 0));
      if (vCoil > rated * 1.5) {
        diagnostics.push({
          id: `rel_ov_${instance.instanceId}`,
          severity: 'warning',
          title: 'Relay Coil Over-Voltage',
          message: `Relay coil sees ${vCoil.toFixed(1)}V across its ${rated}V rated winding, causing excess heating.`,
          fixHint: `Use a ${rated}V supply or select the 12V coil variant in the Inspector.`,
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'coil1' }],
          wireIds: [],
        });
      }
      // Check if an Arduino pin drives the coil directly without a transistor driver
      const coilWires = allWires.filter(
        (w) =>
          (w.from.partInstanceId === instance.instanceId && (w.from.pinId === 'coil1' || w.from.pinId === 'coil2')) ||
          (w.to.partInstanceId === instance.instanceId && (w.to.pinId === 'coil1' || w.to.pinId === 'coil2'))
      );
      const directUno = coilWires.some((w) => {
        const otherId = w.from.partInstanceId === instance.instanceId ? w.to.partInstanceId : w.from.partInstanceId;
        const otherPart = allParts.find((p) => p.instanceId === otherId);
        const otherPin = w.from.partInstanceId === instance.instanceId ? w.to.pinId : w.from.pinId;
        return otherPart?.partId === 'arduino-uno' && otherPin.startsWith('D');
      });
      if (directUno) {
        diagnostics.push({
          id: `rel_uno_${instance.instanceId}`,
          severity: 'error',
          title: 'Do Not Drive Relay Coil Straight from Arduino Pin!',
          message: 'A 5V relay coil draws ~71 mA and creates inductive flyback spikes when turned off, risking ATmega328P pin damage.',
          fixHint: 'Drive the relay coil using a PN2222A NPN transistor, a 1kΩ base resistor, and a 1N4007 flyback diode across the coil.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'coil1' }],
          wireIds: coilWires.map((w) => w.id),
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const rated = Number(instance.props.coilVoltage ?? 5);
    const vCoil = Math.abs((runtime.pinVoltages.coil1 ?? 0) - (runtime.pinVoltages.coil2 ?? 0));
    const energized = isRunning && vCoil >= rated * 0.72;
    return (
      <g>
        {[20, 70].map((y) => (
          <g key={`l-${y}`}>
            <line x1="0" y1={y} x2="14" y2={y} stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
            <line x1="0" y1={y} x2="14" y2={y} stroke={y === 20 ? '#fb923c' : '#94a3b8'} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ))}
        {[20, 45, 70].map((y) => (
          <g key={`r-${y}`}>
            <line x1="96" y1={y} x2="110" y2={y} stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
            <line x1="96" y1={y} x2="110" y2={y} stroke={y === 45 ? '#ff7a3d' : '#cbd5e1'} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ))}

        {/* Songle SRD Cobalt-Blue Molded Block */}
        <rect x="13" y="6" width="84" height="78" rx="4" fill="#0369a1" stroke="#0b0e14" strokeWidth="2.4" />
        <rect x="17" y="10" width="76" height="70" rx="2" fill="#0284c7" stroke="#0c4a6e" strokeWidth="1" />
        {/* Printed Coil + Armature Diagram */}
        <path d="M 27 28 Q 34 36 27 45 Q 34 54 27 62" fill="none" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="86" y1="45" x2="64" y2={energized ? 25 : 64} stroke={energized ? '#ff7a3d' : '#f8fafc'} strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="86" cy="45" r="3" fill="#ff7a3d" stroke="#0b0e14" strokeWidth="1" />
        <circle cx="64" cy="23" r="2.8" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1" />
        <circle cx="64" cy="66" r="2.8" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1" />

        <text x="53" y="40" textAnchor="middle" fill="#ffffff" fontSize="6.8" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          SRD-{instance.props.coilVoltage}VDC
        </text>
        <text x="53" y="50" textAnchor="middle" fill="#bae6fd" fontSize="5.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          10A 250VAC
        </text>
        <text x="20" y="22" fill="#fde047" fontSize="5.8" fontWeight="800">A1</text>
        <text x="20" y="72" fill="#cbd5e1" fontSize="5.8" fontWeight="800">A2</text>
        <text x="92" y="22" textAnchor="end" fill="#ffffff" fontSize="5.8" fontWeight="800">NO</text>
        <text x="92" y="47" textAnchor="end" fill="#fed7aa" fontSize="5.8" fontWeight="800">COM</text>
        <text x="92" y="72" textAnchor="end" fill="#ffffff" fontSize="5.8" fontWeight="800">NC</text>
      </g>
    );
  },
};
