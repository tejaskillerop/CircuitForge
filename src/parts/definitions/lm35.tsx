import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface Lm35Props extends Record<string, unknown> {
  temperatureC: number;
}

export const lm35Part: PartDefinition<Lm35Props> = {
  id: 'lm35',
  name: 'LM35 Temp Sensor',
  category: 'input',
  description: 'Precision analog Celsius temperature sensor (10 mV/°C linear output, 0°C to +100°C).',
  pinoutNote:
    'TI LM35DZ TO-92 bottom/flat-face view (pins left-to-right): 1 = +Vs (4V–30V), 2 = VOUT (10 mV/°C), 3 = GND (0V).',
  tags: ['lm35', 'temperature', 'sensor', 'analog', 'to-92', 'celsius'],
  width: 80,
  height: 75,
  defaultProps: {
    temperatureC: 25,
  },
  propertySchema: [
    {
      key: 'temperatureC',
      label: 'Ambient Temperature',
      type: 'number',
      unit: '°C',
      min: 0,
      max: 150,
      step: 1,
    },
  ],
  pins: [
    {
      id: 'vcc',
      name: 'Pin 1: +Vs (4V–30V)',
      shortLabel: '+Vs',
      x: 20,
      y: 75,
      side: 'bottom',
      electricalType: 'power',
      maxVoltage: 30,
    },
    {
      id: 'vout',
      name: 'Pin 2: VOUT (10mV/°C)',
      shortLabel: 'OUT',
      x: 40,
      y: 75,
      side: 'bottom',
      electricalType: 'analog',
    },
    {
      id: 'gnd',
      name: 'Pin 3: GND (0V)',
      shortLabel: 'GND',
      x: 60,
      y: 75,
      side: 'bottom',
      electricalType: 'ground',
    },
  ],
  bomSpec: () => ({
    partName: 'LM35DZ Precision Temperature Sensor',
    partNumber: 'LM35DZ/NOPB (TO-92)',
    valueLabel: '10mV/°C • 4–30V',
    category: 'Input',
    approxCostUsd: 1.2,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const hasPrevPass = runtime.pinVoltages.vcc !== undefined;
    const vs = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const powered = hasPrevPass ? vs >= 3.8 && vs <= 32 : true;
    const maxRail = hasPrevPass ? vs - 0.5 : 4.5;
    const temp = Math.max(0, Math.min(150, Number(instance.props.temperatureC ?? 25)));
    const elements: MnaElement[] = [
      {
        kind: 'resistor',
        id: `lm35_pwr_${instance.instanceId}`,
        nodeA: pinNetMap.vcc,
        nodeB: pinNetMap.gnd,
        resistance: 5000,
        pinAId: 'vcc',
        pinBId: 'gnd',
      },
    ];
    if (powered) {
      elements.push({
        kind: 'voltage_source',
        id: `lm35_out_${instance.instanceId}`,
        posNode: pinNetMap.vout,
        negNode: pinNetMap.gnd,
        voltage: Math.min(maxRail, temp * 0.01),
        seriesResistance: 20,
        posPinId: 'vout',
        negPinId: 'gnd',
      });
    } else {
      elements.push({
        kind: 'resistor',
        id: `lm35_off_${instance.instanceId}`,
        nodeA: pinNetMap.vout,
        nodeB: pinNetMap.gnd,
        resistance: 100_000,
        pinAId: 'vout',
      });
    }
    return elements;
  },
  getLiveReading: (runtime, props) => {
    const vout = (runtime.pinVoltages.vout ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const vs = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vs >= 3.8 ? `${props.temperatureC}°C • ${formatVoltage(vout)}` : 'Unpowered (<4V)',
      status: vs > 30 || vs < -0.2 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, connectedPins, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const vs = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if (connectedPins.vout && (!connectedPins.vcc || !connectedPins.gnd)) {
        diagnostics.push({
          id: `lm35_pwr_${instance.instanceId}`,
          severity: 'error',
          title: 'LM35 Sensor Needs Power & Ground',
          message: 'Pin 2 (VOUT) is connected, but Pin 1 (+Vs) and Pin 3 (GND) are not both powered.',
          fixHint: 'Wire Pin 1 (+Vs) to 5V and Pin 3 (GND) to ground.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [
            { partInstanceId: instance.instanceId, pinId: 'vcc' },
            { partInstanceId: instance.instanceId, pinId: 'gnd' },
          ],
          wireIds: [],
        });
      } else if (vs < -0.2) {
        diagnostics.push({
          id: `lm35_rev_${instance.instanceId}`,
          severity: 'error',
          title: 'LM35 Supply Reversed!',
          message: 'Pin 1 (+Vs) is at a lower voltage than Pin 3 (GND), which can damage the TO-92 sensor.',
          fixHint: 'Connect Pin 1 (+Vs) to +5V and Pin 3 (GND) to 0V.',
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
      <line x1="20" y1="50" x2="20" y2="75" stroke="#f97316" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="40" y1="50" x2="40" y2="75" stroke="#38bdf8" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="60" y1="50" x2="60" y2="75" stroke="#94a3b8" strokeWidth="2.8" strokeLinecap="round" />
      <path
        d="M 16 49 L 16 26 A 24 24 0 0 1 64 26 L 64 49 Z"
        fill="#18181b"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.2"
      />
      <rect x="23" y="37" width="34" height="5" rx="2" fill="rgba(255,255,255,0.16)" />
      <text x="40" y="25" textAnchor="middle" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
        LM35DZ
      </text>
      <text x="40" y="34" textAnchor="middle" fill="#fdba74" fontSize="7" fontFamily="JetBrains Mono, monospace">
        {instance.props.temperatureC}°C
      </text>
      <text x="20" y="65" textAnchor="middle" fill="#fb923c" fontSize="6.5" fontWeight="700">+Vs</text>
      <text x="40" y="65" textAnchor="middle" fill="#38bdf8" fontSize="6.5" fontWeight="700">OUT</text>
      <text x="60" y="65" textAnchor="middle" fill="#2dd4bf" fontSize="6.5" fontWeight="700">GND</text>
    </g>
  ),
};
