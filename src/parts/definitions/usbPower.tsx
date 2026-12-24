import { Diagnostic, PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export interface UsbPowerProps extends Record<string, unknown> {
  voltage: number;
}

export const usbPowerPart: PartDefinition<UsbPowerProps> = {
  id: 'usb-power',
  name: 'USB 5V Supply',
  category: 'power',
  description: '4-pin USB Type-A power breakout with Pin 1 VBUS (+5V), Pin 2 D-, Pin 3 D+, Pin 4 GND (500 mA limit).',
  pinoutNote:
    'USB 2.0 Type-A standard 4-pin receptacle pinout (top-to-bottom): 1 = VBUS (+5V), 2 = D- (Data-), 3 = D+ (Data+), 4 = GND (0V).',
  tags: ['usb', '5v', 'power', 'supply', 'regulated', 'breakout'],
  width: 95,
  height: 70,
  defaultProps: {
    voltage: 5,
  },
  propertySchema: [
    {
      key: 'voltage',
      label: 'Rail Voltage',
      type: 'select',
      options: [
        { label: '5.0V (USB Standard)', value: 5 },
        { label: '3.3V (Regulated)', value: 3.3 },
      ],
    },
  ],
  pins: [
    {
      id: 'vcc',
      name: 'Pin 1: VBUS (+5V)',
      shortLabel: '5V',
      x: 95,
      y: 12,
      side: 'right',
      electricalType: 'power',
      maxCurrentMa: 500,
    },
    {
      id: 'dm',
      name: 'Pin 2: D- (USB Data-)',
      shortLabel: 'D-',
      x: 95,
      y: 27,
      side: 'right',
      electricalType: 'digital',
      optional: true,
    },
    {
      id: 'dp',
      name: 'Pin 3: D+ (USB Data+)',
      shortLabel: 'D+',
      x: 95,
      y: 43,
      side: 'right',
      electricalType: 'digital',
      optional: true,
    },
    {
      id: 'gnd',
      name: 'Pin 4: GND (0V)',
      shortLabel: 'GND',
      x: 95,
      y: 58,
      side: 'right',
      electricalType: 'ground',
    },
  ],
  bomSpec: (props) => ({
    partName: `USB ${props.voltage}V Breakout Supply (4-Pin)`,
    partNumber: 'USB-A-BRK4',
    valueLabel: `${props.voltage}V / 500mA`,
    category: 'Power',
    approxCostUsd: 3.0,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    {
      kind: 'voltage_source',
      id: `usb_${instance.instanceId}`,
      posNode: pinNetMap.vcc,
      negNode: pinNetMap.gnd,
      voltage: Number(instance.props.voltage ?? 5),
      seriesResistance: 0.05,
      posPinId: 'vcc',
      negPinId: 'gnd',
    },
    { kind: 'resistor', id: `usb_dm_${instance.instanceId}`, nodeA: pinNetMap.dm, nodeB: pinNetMap.gnd, resistance: 15_000, pinAId: 'dm' },
    { kind: 'resistor', id: `usb_dp_${instance.instanceId}`, nodeA: pinNetMap.dp, nodeB: pinNetMap.gnd, resistance: 15_000, pinAId: 'dp' },
  ],
  getLiveReading: (runtime, props) => {
    const iOut = Math.abs(runtime.pinCurrents.vcc ?? 0);
    return {
      label: `${formatVoltage(Number(props.voltage ?? 5))} • ${formatCurrent(iOut)}`,
      status: iOut > 0.5 ? 'danger' : iOut > 0.4 ? 'warning' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const iOut = Math.abs(runtime.pinCurrents.vcc ?? 0);
      if (iOut > 0.5) {
        diagnostics.push({
          id: `usb_over_${instance.instanceId}`,
          severity: 'error',
          title: 'USB Current Limit Exceeded',
          message: `Circuit is drawing ${formatCurrent(iOut)}, above a standard USB port's 500 mA limit.`,
          fixHint: 'Reduce load current or power heavy motors from an external battery pack.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance }) => (
    <g>
      <defs>
        <linearGradient id={`usbPcb-${instance.instanceId}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e3a5f" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="82" height="58" rx="10" fill={`url(#usbPcb-${instance.instanceId})`} stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
      <rect x="0" y="18" width="22" height="34" rx="4" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
      <rect x="4" y="23" width="12" height="24" rx="2.5" fill="#475569" />
      <rect x="82" y="9" width="13" height="6" rx="2" fill="#f97316" />
      <rect x="82" y="24" width="13" height="6" rx="2" fill="#94a3b8" />
      <rect x="82" y="40" width="13" height="6" rx="2" fill="#94a3b8" />
      <rect x="82" y="55" width="13" height="6" rx="2" fill="#14b8a6" />
      <rect x="26" y="10" width="46" height="5" rx="2.5" fill="rgba(255,255,255,0.22)" />
      <text x="45" y="38" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        USB {instance.props.voltage}V
      </text>
      <text x="79" y="14.5" textAnchor="end" fill="#fdba74" fontSize="6.5" fontFamily="JetBrains Mono, monospace">VBUS</text>
      <text x="79" y="29.5" textAnchor="end" fill="#cbd5e1" fontSize="6.5" fontFamily="JetBrains Mono, monospace">D-</text>
      <text x="79" y="45.5" textAnchor="end" fill="#cbd5e1" fontSize="6.5" fontFamily="JetBrains Mono, monospace">D+</text>
      <text x="79" y="60.5" textAnchor="end" fill="#5eead4" fontSize="6.5" fontFamily="JetBrains Mono, monospace">GND</text>
    </g>
  ),
};
