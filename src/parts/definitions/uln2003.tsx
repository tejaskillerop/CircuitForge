import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const uln2003Part: PartDefinition = {
  id: 'uln2003',
  name: 'ULN2003 Darlington Array',
  category: 'ic',
  description: '7-channel high-current Darlington transistor sink array (DIP-16, 500 mA/ch up to 50V) with built-in clamp diodes.',
  pinoutNote:
    'TI ULN2003AN DIP-16 datasheet pinout: 1–7 = IN1..IN7 (left), 8 = GND (Emitter), 9 = COM (Freewheeling Flyback Common), 10–16 = OUT7..OUT1 (open-collector low-side sinks on right).',
  tags: ['uln2003', 'darlington', 'stepper', 'relay', 'driver', 'dip-16', 'ic'],
  model3d: { kind: 'dip-ic' },
  width: 140,
  height: 180,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'in1', name: 'Pin 1: IN1', shortLabel: 'IN1', x: 0, y: 20, side: 'left', electricalType: 'digital', optional: true },
    { id: 'in2', name: 'Pin 2: IN2', shortLabel: 'IN2', x: 0, y: 40, side: 'left', electricalType: 'digital', optional: true },
    { id: 'in3', name: 'Pin 3: IN3', shortLabel: 'IN3', x: 0, y: 60, side: 'left', electricalType: 'digital', optional: true },
    { id: 'in4', name: 'Pin 4: IN4', shortLabel: 'IN4', x: 0, y: 80, side: 'left', electricalType: 'digital', optional: true },
    { id: 'in5', name: 'Pin 5: IN5', shortLabel: 'IN5', x: 0, y: 100, side: 'left', electricalType: 'digital', optional: true },
    { id: 'in6', name: 'Pin 6: IN6', shortLabel: 'IN6', x: 0, y: 120, side: 'left', electricalType: 'digital', optional: true },
    { id: 'in7', name: 'Pin 7: IN7', shortLabel: 'IN7', x: 0, y: 140, side: 'left', electricalType: 'digital', optional: true },
    { id: 'gnd', name: 'Pin 8: GND (Common Emitter)', shortLabel: 'GND', x: 0, y: 160, side: 'left', electricalType: 'ground' },

    { id: 'com', name: 'Pin 9: COM (Clamp Diode Common)', shortLabel: 'COM', x: 140, y: 160, side: 'right', electricalType: 'power', optional: true },
    { id: 'out7', name: 'Pin 10: OUT7 (Sink)', shortLabel: 'O7', x: 140, y: 140, side: 'right', electricalType: 'output', optional: true, maxCurrentMa: 500 },
    { id: 'out6', name: 'Pin 11: OUT6 (Sink)', shortLabel: 'O6', x: 140, y: 120, side: 'right', electricalType: 'output', optional: true, maxCurrentMa: 500 },
    { id: 'out5', name: 'Pin 12: OUT5 (Sink)', shortLabel: 'O5', x: 140, y: 100, side: 'right', electricalType: 'output', optional: true, maxCurrentMa: 500 },
    { id: 'out4', name: 'Pin 13: OUT4 (Sink)', shortLabel: 'O4', x: 140, y: 80, side: 'right', electricalType: 'output', optional: true, maxCurrentMa: 500 },
    { id: 'out3', name: 'Pin 14: OUT3 (Sink)', shortLabel: 'O3', x: 140, y: 60, side: 'right', electricalType: 'output', optional: true, maxCurrentMa: 500 },
    { id: 'out2', name: 'Pin 15: OUT2 (Sink)', shortLabel: 'O2', x: 140, y: 40, side: 'right', electricalType: 'output', optional: true, maxCurrentMa: 500 },
    { id: 'out1', name: 'Pin 16: OUT1 (Sink)', shortLabel: 'O1', x: 140, y: 20, side: 'right', electricalType: 'output', optional: true, maxCurrentMa: 500 },
  ],
  bomSpec: () => ({
    partName: 'ULN2003A 7-Ch Darlington Array (DIP-16)',
    partNumber: 'ULN2003AN',
    valueLabel: '50V / 500mA per ch',
    category: 'Drivers & ICs',
    approxCostUsd: 0.4,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const gndV = runtime.pinVoltages.gnd ?? 0;
    const elements: MnaElement[] = [];
    for (let ch = 1; ch <= 7; ch++) {
      const inPin = `in${ch}`;
      const outPin = `out${ch}`;
      elements.push({ kind: 'resistor', id: `uln_in${ch}_${instance.instanceId}`, nodeA: pinNetMap[inPin], nodeB: pinNetMap.gnd, resistance: 2700, pinAId: inPin, pinBId: 'gnd' });
      const vin = (runtime.pinVoltages[inPin] ?? 0) - gndV;
      elements.push({ kind: 'resistor', id: `uln_out${ch}_${instance.instanceId}`, nodeA: pinNetMap[outPin], nodeB: pinNetMap.gnd, resistance: vin >= 2.0 ? 2.5 : 10_000_000, pinAId: outPin, pinBId: 'gnd' });
      elements.push({ kind: 'diode', id: `uln_d${ch}_${instance.instanceId}`, anodeNode: pinNetMap[outPin], cathodeNode: pinNetMap.com, forwardVoltage: 0.8, onResistance: 1, anodePinId: outPin, cathodePinId: 'com' });
    }
    return elements;
  },
  getLiveReading: (runtime) => {
    const i1 = Math.abs(runtime.pinCurrents.out1 ?? 0);
    return { label: `OUT1 sink ${formatCurrent(i1)}`, status: i1 > 0.5 ? 'danger' : 'normal' };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      for (let ch = 1; ch <= 7; ch++) {
        const ma = Math.abs(runtime.pinCurrents[`out${ch}`] ?? 0) * 1000;
        if (ma > 500) {
          diagnostics.push({
            id: `uln_oc_${instance.instanceId}_${ch}`,
            severity: 'error',
            title: `ULN2003 Channel ${ch} Overcurrent!`,
            message: `OUT${ch} is sinking ${ma.toFixed(0)} mA (max 500 mA per channel).`,
            fixHint: 'Split current across two parallel channels or upgrade to an IRF540 MOSFET.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: `out${ch}` }],
            wireIds: [],
          });
        }
      }
      return diagnostics;
    },
  ],
  renderSvg: () => {
    const left = ['1 IN1', '2 IN2', '3 IN3', '4 IN4', '5 IN5', '6 IN6', '7 IN7', '8 GND'];
    const right = ['OUT1 16', 'OUT2 15', 'OUT3 14', 'OUT4 13', 'OUT5 12', 'OUT6 11', 'OUT7 10', 'COM 9'];
    return (
      <g>
        {[20, 40, 60, 80, 100, 120, 140, 160].map((y, i) => (
          <g key={y}>
            <rect x="0" y={y - 3} width="16" height="6" rx="2" fill="#cbd5e1" />
            <rect x="124" y={y - 3} width="16" height="6" rx="2" fill="#cbd5e1" />
            <text x="20" y={y + 2.5} fill={i === 7 ? '#2dd4bf' : '#cbd5e1'} fontSize="5.8" fontFamily="JetBrains Mono, monospace">{left[i]}</text>
            <text x="120" y={y + 2.5} textAnchor="end" fill={i === 7 ? '#fb923c' : '#cbd5e1'} fontSize="5.8" fontFamily="JetBrains Mono, monospace">{right[i]}</text>
          </g>
        ))}
        <rect x="15" y="6" width="110" height="168" rx="10" fill="#18181b" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
        <path d="M 60 6 A 10 10 0 0 0 80 6" fill="#09090b" stroke="rgba(255,255,255,0.28)" />
        <text x="70" y="90" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">ULN2003</text>
        <text x="70" y="102" textAnchor="middle" fill="#64748b" fontSize="6.5" fontFamily="JetBrains Mono, monospace">DIP-16</text>
      </g>
    );
  },
};
