import { Diagnostic, PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const pc817Part: PartDefinition = {
  id: 'pc817',
  name: 'PC817 Optocoupler',
  category: 'ic',
  description: '4-pin DIP galvanic optical isolator pairing an IR LED emitter with an isolated NPN phototransistor.',
  pinoutNote:
    'Sharp PC817X DIP-4 counter-clockwise pinout (dot/notch marks Pin 1): 1 = Anode (+), 2 = Cathode (-), 3 = Emitter (E), 4 = Collector (C). Input LED requires a series resistor (Vf ≈ 1.2V, 5–20 mA safe, 50 mA abs max).',
  tags: ['pc817', 'optocoupler', 'optoisolator', 'isolation', 'dip-4', 'ic'],
  width: 100,
  height: 70,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'anode', name: 'Pin 1: LED Anode (+)', shortLabel: 'A+', x: 0, y: 20, side: 'left', electricalType: 'passive', maxCurrentMa: 50, requiresSeriesResistor: true },
    { id: 'cathode', name: 'Pin 2: LED Cathode (-)', shortLabel: 'K-', x: 0, y: 50, side: 'left', electricalType: 'passive' },
    { id: 'emitter', name: 'Pin 3: Phototransistor Emitter (E)', shortLabel: 'E', x: 100, y: 50, side: 'right', electricalType: 'passive' },
    { id: 'collector', name: 'Pin 4: Phototransistor Collector (C)', shortLabel: 'C', x: 100, y: 20, side: 'right', electricalType: 'passive', maxCurrentMa: 50 },
  ],
  bomSpec: () => ({
    partName: 'PC817 Optocoupler (DIP-4)',
    partNumber: 'PC817X',
    valueLabel: '5kVrms Isolation • 1.2V IR Vf',
    category: 'Drivers & ICs',
    approxCostUsd: 0.25,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const ledMa = Math.max(0, -(runtime.pinCurrents.anode ?? 0)) * 1000;
    const coupled = ledMa >= 2.0;
    return [
      { kind: 'diode', id: `pc817_led_${instance.instanceId}`, anodeNode: pinNetMap.anode, cathodeNode: pinNetMap.cathode, forwardVoltage: 1.2, onResistance: 1.5, anodePinId: 'anode', cathodePinId: 'cathode' },
      { kind: 'resistor', id: `pc817_ce_${instance.instanceId}`, nodeA: pinNetMap.collector, nodeB: pinNetMap.emitter, resistance: coupled ? 15 : 1_000_000_000, pinAId: 'collector', pinBId: 'emitter' },
    ];
  },
  getLiveReading: (runtime) => {
    const ledMa = Math.max(0, -(runtime.pinCurrents.anode ?? 0)) * 1000;
    return {
      label: ledMa >= 2.0 ? `COUPLED • LED ${ledMa.toFixed(1)}mA` : `ISOLATED • ${formatCurrent(ledMa / 1000)}`,
      status: ledMa > 50 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const ledMa = Math.max(0, -(runtime.pinCurrents.anode ?? 0)) * 1000;
      if (ledMa > 50) {
        diagnostics.push({
          id: `pc817_led_oc_${instance.instanceId}`,
          severity: 'error',
          title: 'PC817 Input LED Needs a Resistor!',
          message: `IR LED current (${ledMa.toFixed(1)} mA) exceeds the PC817 50 mA absolute maximum.`,
          fixHint: 'Add a 220Ω–330Ω resistor in series with Pin 1 (Anode).',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'anode' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ isRunning, runtime }) => {
    const ledMa = Math.max(0, -(runtime.pinCurrents.anode ?? 0)) * 1000;
    const coupled = isRunning && ledMa >= 2.0;
    return (
      <g>
        <rect x="0" y="17" width="16" height="6" rx="2" fill="#cbd5e1" />
        <rect x="0" y="47" width="16" height="6" rx="2" fill="#cbd5e1" />
        <rect x="84" y="17" width="16" height="6" rx="2" fill="#cbd5e1" />
        <rect x="84" y="47" width="16" height="6" rx="2" fill="#cbd5e1" />
        <rect x="14" y="8" width="72" height="54" rx="8" fill="#18181b" stroke={coupled ? '#2dd4bf' : 'rgba(255,255,255,0.4)'} strokeWidth="1.2" />
        <circle cx="22" cy="16" r="2.2" fill="#94a3b8" />
        <text x="50" y="38" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">PC817</text>
        <text x="20" y="22.5" fill="#fb923c" fontSize="6" fontFamily="JetBrains Mono, monospace">1 A+</text>
        <text x="20" y="52.5" fill="#94a3b8" fontSize="6" fontFamily="JetBrains Mono, monospace">2 K-</text>
        <text x="80" y="22.5" textAnchor="end" fill="#38bdf8" fontSize="6" fontFamily="JetBrains Mono, monospace">C 4</text>
        <text x="80" y="52.5" textAnchor="end" fill="#2dd4bf" fontSize="6" fontFamily="JetBrains Mono, monospace">E 3</text>
      </g>
    );
  },
};
