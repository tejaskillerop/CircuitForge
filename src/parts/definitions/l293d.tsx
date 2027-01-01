import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface L293dProps extends Record<string, unknown> {
  channel1Active: boolean;
}

export const l293dPart: PartDefinition<L293dProps> = {
  id: 'l293d',
  name: 'L293D Motor Driver',
  category: 'ic',
  description: 'DIP-16 Quadruple Half-H Driver (Dual H-Bridge) for safely driving up to two DC motors at 600 mA/ch.',
  pinoutNote:
    'Texas Instruments L293DNE DIP-16 datasheet pinout (pins 1–8 down left edge, pins 9–16 up right edge). Both Channel 1 (1,2EN / 1A / 2A / 1Y / 2Y) and Channel 2 (3,4EN / 3A / 4A / 3Y / 4Y) are functional, with all four center heat-sink GND pins (4, 5, 12, 13) internally bridged.',
  tags: ['l293d', 'h-bridge', 'motor driver', 'dip-16', 'ic', 'robot'],
  model3d: { kind: 'dip-ic' },
  width: 140,
  height: 180,
  defaultProps: {
    channel1Active: true,
  },
  propertySchema: [],
  pins: [
    // Left side top-to-bottom: Pins 1..8
    { id: 'en1', name: 'Pin 1: 1,2EN (Enable Ch1)', shortLabel: 'EN1', x: 0, y: 20, side: 'left', electricalType: 'digital' },
    { id: 'in1', name: 'Pin 2: 1A (Input 1)', shortLabel: 'IN1', x: 0, y: 40, side: 'left', electricalType: 'digital' },
    { id: 'out1', name: 'Pin 3: 1Y (Output 1)', shortLabel: 'OUT1', x: 0, y: 60, side: 'left', electricalType: 'output', maxCurrentMa: 600 },
    { id: 'gnd', name: 'Pin 4: GND / Heat Sink', shortLabel: 'GND', x: 0, y: 80, side: 'left', electricalType: 'ground' },
    { id: 'gnd2', name: 'Pin 5: GND / Heat Sink', shortLabel: 'GND', x: 0, y: 100, side: 'left', electricalType: 'ground', optional: true },
    { id: 'out2', name: 'Pin 6: 2Y (Output 2)', shortLabel: 'OUT2', x: 0, y: 120, side: 'left', electricalType: 'output', maxCurrentMa: 600 },
    { id: 'in2', name: 'Pin 7: 2A (Input 2)', shortLabel: 'IN2', x: 0, y: 140, side: 'left', electricalType: 'digital' },
    { id: 'vcc2', name: 'Pin 8: VCC2 (Motor Supply)', shortLabel: 'VCC2', x: 0, y: 160, side: 'left', electricalType: 'power', maxVoltage: 36 },

    // Right side bottom-to-top: Pins 9..16
    { id: 'en2', name: 'Pin 9: 3,4EN (Enable Ch2)', shortLabel: 'EN2', x: 140, y: 160, side: 'right', electricalType: 'digital', optional: true },
    { id: 'in3', name: 'Pin 10: 3A (Input 3)', shortLabel: 'IN3', x: 140, y: 140, side: 'right', electricalType: 'digital', optional: true },
    { id: 'out3', name: 'Pin 11: 3Y (Output 3)', shortLabel: 'OUT3', x: 140, y: 120, side: 'right', electricalType: 'output', maxCurrentMa: 600, optional: true },
    { id: 'gnd3', name: 'Pin 12: GND / Heat Sink', shortLabel: 'GND', x: 140, y: 100, side: 'right', electricalType: 'ground', optional: true },
    { id: 'gnd4', name: 'Pin 13: GND / Heat Sink', shortLabel: 'GND', x: 140, y: 80, side: 'right', electricalType: 'ground', optional: true },
    { id: 'out4', name: 'Pin 14: 4Y (Output 4)', shortLabel: 'OUT4', x: 140, y: 60, side: 'right', electricalType: 'output', maxCurrentMa: 600, optional: true },
    { id: 'in4', name: 'Pin 15: 4A (Input 4)', shortLabel: 'IN4', x: 140, y: 40, side: 'right', electricalType: 'digital', optional: true },
    { id: 'vcc1', name: 'Pin 16: VCC1 (Logic 5V)', shortLabel: 'VCC1', x: 140, y: 20, side: 'right', electricalType: 'power', maxVoltage: 7 },
  ],
  bomSpec: () => ({
    partName: 'L293D Dual H-Bridge Driver IC',
    partNumber: 'L293DNE (DIP-16)',
    valueLabel: '600mA/ch • 4.5–36V',
    category: 'Drivers & ICs',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const elements: MnaElement[] = [
      // Bridge all four internal heat-sink ground pins (4, 5, 12, 13)
      { kind: 'resistor', id: `l293_g2_${instance.instanceId}`, nodeA: pinNetMap.gnd2, nodeB: pinNetMap.gnd, resistance: 0.01, pinAId: 'gnd2', pinBId: 'gnd' },
      { kind: 'resistor', id: `l293_g3_${instance.instanceId}`, nodeA: pinNetMap.gnd3, nodeB: pinNetMap.gnd, resistance: 0.01, pinAId: 'gnd3', pinBId: 'gnd' },
      { kind: 'resistor', id: `l293_g4_${instance.instanceId}`, nodeA: pinNetMap.gnd4, nodeB: pinNetMap.gnd, resistance: 0.01, pinAId: 'gnd4', pinBId: 'gnd' },
      // Logic supply + digital input impedances
      { kind: 'resistor', id: `l293_v1_${instance.instanceId}`, nodeA: pinNetMap.vcc1, nodeB: pinNetMap.gnd, resistance: 1000, pinAId: 'vcc1', pinBId: 'gnd' },
      { kind: 'resistor', id: `l293_en1_${instance.instanceId}`, nodeA: pinNetMap.en1, nodeB: pinNetMap.gnd, resistance: 50_000, pinAId: 'en1' },
      { kind: 'resistor', id: `l293_in1_${instance.instanceId}`, nodeA: pinNetMap.in1, nodeB: pinNetMap.gnd, resistance: 50_000, pinAId: 'in1' },
      { kind: 'resistor', id: `l293_in2_${instance.instanceId}`, nodeA: pinNetMap.in2, nodeB: pinNetMap.gnd, resistance: 50_000, pinAId: 'in2' },
      { kind: 'resistor', id: `l293_en2_${instance.instanceId}`, nodeA: pinNetMap.en2, nodeB: pinNetMap.gnd, resistance: 50_000, pinAId: 'en2' },
      { kind: 'resistor', id: `l293_in3_${instance.instanceId}`, nodeA: pinNetMap.in3, nodeB: pinNetMap.gnd, resistance: 50_000, pinAId: 'in3' },
      { kind: 'resistor', id: `l293_in4_${instance.instanceId}`, nodeA: pinNetMap.in4, nodeB: pinNetMap.gnd, resistance: 50_000, pinAId: 'in4' },
    ];

    const gndV = runtime.pinVoltages.gnd ?? 0;
    const vcc1 = (runtime.pinVoltages.vcc1 ?? 0) - gndV;
    const vcc2 = (runtime.pinVoltages.vcc2 ?? 0) - gndV;

    // Channel 1
    const en1 = (runtime.pinVoltages.en1 ?? 0) - gndV;
    const in1 = (runtime.pinVoltages.in1 ?? 0) - gndV;
    const in2 = (runtime.pinVoltages.in2 ?? 0) - gndV;
    if (vcc1 >= 4 && vcc2 > 1 && en1 >= 2) {
      elements.push(
        { kind: 'voltage_source', id: `l293_o1_${instance.instanceId}`, posNode: pinNetMap.out1, negNode: pinNetMap.gnd, voltage: in1 >= 2 ? Math.max(0, vcc2 - 1.2) : 0, seriesResistance: 2, posPinId: 'out1' },
        { kind: 'voltage_source', id: `l293_o2_${instance.instanceId}`, posNode: pinNetMap.out2, negNode: pinNetMap.gnd, voltage: in2 >= 2 ? Math.max(0, vcc2 - 1.2) : 0, seriesResistance: 2, posPinId: 'out2' }
      );
    } else {
      elements.push(
        { kind: 'resistor', id: `l293_o1_off_${instance.instanceId}`, nodeA: pinNetMap.out1, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'out1' },
        { kind: 'resistor', id: `l293_o2_off_${instance.instanceId}`, nodeA: pinNetMap.out2, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'out2' }
      );
    }

    // Channel 2
    const en2 = (runtime.pinVoltages.en2 ?? 0) - gndV;
    const in3 = (runtime.pinVoltages.in3 ?? 0) - gndV;
    const in4 = (runtime.pinVoltages.in4 ?? 0) - gndV;
    if (vcc1 >= 4 && vcc2 > 1 && en2 >= 2) {
      elements.push(
        { kind: 'voltage_source', id: `l293_o3_${instance.instanceId}`, posNode: pinNetMap.out3, negNode: pinNetMap.gnd, voltage: in3 >= 2 ? Math.max(0, vcc2 - 1.2) : 0, seriesResistance: 2, posPinId: 'out3' },
        { kind: 'voltage_source', id: `l293_o4_${instance.instanceId}`, posNode: pinNetMap.out4, negNode: pinNetMap.gnd, voltage: in4 >= 2 ? Math.max(0, vcc2 - 1.2) : 0, seriesResistance: 2, posPinId: 'out4' }
      );
    } else {
      elements.push(
        { kind: 'resistor', id: `l293_o3_off_${instance.instanceId}`, nodeA: pinNetMap.out3, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'out3' },
        { kind: 'resistor', id: `l293_o4_off_${instance.instanceId}`, nodeA: pinNetMap.out4, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'out4' }
      );
    }

    return elements;
  },
  getLiveReading: (runtime) => {
    const outDiff = (runtime.pinVoltages.out1 ?? 0) - (runtime.pinVoltages.out2 ?? 0);
    return {
      label: `OUT1-2 Δ ${formatVoltage(outDiff)}`,
      status: 'normal',
    };
  },
  checkerRules: [
    ({ instance, connectedPins }) => {
      const diagnostics: Diagnostic[] = [];
      const anyOut = connectedPins.out1 || connectedPins.out2 || connectedPins.out3 || connectedPins.out4;
      const anyGnd = connectedPins.gnd || connectedPins.gnd2 || connectedPins.gnd3 || connectedPins.gnd4;
      if (anyOut) {
        if (!connectedPins.vcc1 || !anyGnd) {
          diagnostics.push({
            id: `l293_pwr_${instance.instanceId}`,
            severity: 'error',
            title: 'L293D Logic Power Missing',
            message: 'The L293D motor driver needs Pin 16 (VCC1 5V) and at least one GND pin (4, 5, 12, or 13) connected.',
            fixHint: 'Connect Pin 16 (VCC1) to 5V and Pin 4 (GND) to ground.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [
              { partInstanceId: instance.instanceId, pinId: 'vcc1' },
              { partInstanceId: instance.instanceId, pinId: 'gnd' },
            ],
            wireIds: [],
          });
        }
        if (!connectedPins.vcc2) {
          diagnostics.push({
            id: `l293_vcc2_${instance.instanceId}`,
            severity: 'warning',
            title: 'L293D Motor Supply (Pin 8 VCC2) Unconnected',
            message: 'Pin 8 (VCC2) powers the H-bridge motor outputs. Without it, motors receive 0V.',
            fixHint: 'Wire Pin 8 (VCC2) to your motor battery or external supply.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc2' }],
            wireIds: [],
          });
        }
      }
      return diagnostics;
    },
  ],
  renderSvg: () => {
    const leftLabels = ['1 EN1', '2 IN1', '3 OUT1', '4 GND', '5 GND', '6 OUT2', '7 IN2', '8 VCC2'];
    const rightLabels = ['VCC1 16', 'IN4 15', 'OUT4 14', 'GND 13', 'GND 12', 'OUT3 11', 'IN3 10', 'EN2 9'];
    return (
      <g>
        {[20, 40, 60, 80, 100, 120, 140, 160].map((y) => (
          <g key={y}>
            <rect x="0" y={y - 3.5} width="16" height="7" rx="1.5" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.5" />
            <rect x="124" y={y - 3.5} width="16" height="7" rx="1.5" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.5" />
          </g>
        ))}
        {/* Matte PDIP-16 Epoxy Package + Notch + Pin 1 Dot */}
        <rect x="14" y="6" width="112" height="168" rx="4" fill="#181b20" stroke="#0b0e14" strokeWidth="2.4" />
        <rect x="18" y="10" width="104" height="160" rx="2" fill="#232832" stroke="#334155" strokeWidth="1" />
        <path d="M 60 6 A 10 10 0 0 0 80 6" fill="#090d16" stroke="#0b0e14" strokeWidth="1.6" />
        <circle cx="24" cy="14" r="2.6" fill="#ff7a3d" stroke="#0b0e14" strokeWidth="1" />

        {/* Center GND Thermal Tie Strip */}
        <rect x="20" y="76" width="100" height="28" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1" />
        <text x="70" y="88" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">L293DNE</text>
        <text x="70" y="99" textAnchor="middle" fill="#eab308" fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">DUAL H-BRIDGE</text>

        {[20, 40, 60, 80, 100, 120, 140, 160].map((y, idx) => (
          <g key={`lbl-${y}`}>
            <text
              x="21"
              y={y + 2.5}
              fill={idx === 3 || idx === 4 ? '#2dd4bf' : idx === 7 ? '#fb923c' : '#cbd5e1'}
              fontSize="6"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {leftLabels[idx]}
            </text>
            <text
              x="119"
              y={y + 2.5}
              textAnchor="end"
              fill={idx === 3 || idx === 4 ? '#2dd4bf' : idx === 0 ? '#fb923c' : '#cbd5e1'}
              fontSize="6"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {rightLabels[idx]}
            </text>
          </g>
        ))}
      </g>
    );
  },
};
