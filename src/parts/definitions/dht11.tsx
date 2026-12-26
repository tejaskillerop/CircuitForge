import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface Dht11Props extends Record<string, unknown> {
  temperatureC: number;
  humidityPct: number;
}

export const dht11Part: PartDefinition<Dht11Props> = {
  id: 'dht11',
  name: 'DHT11 Humidity & Temp',
  category: 'input',
  description: 'Digital humidity & temperature sensor (20–80% RH, 0–50°C) in signature 4-pin perforated blue housing.',
  pinoutNote:
    'Aosong DHT11 bare 4-pin front grid left-to-right: 1 = VDD (3.3V–5.5V), 2 = DATA (1-Wire digital with pull-up), 3 = NC (Not Connected), 4 = GND. Note: 3-pin PCB breakout variants vary by vendor.',
  tags: ['dht11', 'humidity', 'temperature', 'sensor', 'digital', 'weather'],
  width: 90,
  height: 95,
  defaultProps: {
    temperatureC: 24,
    humidityPct: 55,
  },
  propertySchema: [
    { key: 'temperatureC', label: 'Temperature', type: 'number', unit: '°C', min: 0, max: 50, step: 1 },
    { key: 'humidityPct', label: 'Relative Humidity', type: 'number', unit: '%RH', min: 20, max: 90, step: 5 },
  ],
  pins: [
    { id: 'vcc', name: 'Pin 1: VDD (3.3V–5.5V)', shortLabel: 'VDD', x: 18, y: 95, side: 'bottom', electricalType: 'power', maxVoltage: 5.5 },
    { id: 'data', name: 'Pin 2: DATA (1-Wire Signal)', shortLabel: 'DAT', x: 36, y: 95, side: 'bottom', electricalType: 'digital' },
    { id: 'nc', name: 'Pin 3: NC (Not Connected)', shortLabel: 'NC', x: 54, y: 95, side: 'bottom', electricalType: 'passive', optional: true },
    { id: 'gnd', name: 'Pin 4: GND (0V)', shortLabel: 'GND', x: 72, y: 95, side: 'bottom', electricalType: 'ground' },
  ],
  bomSpec: () => ({
    partName: 'DHT11 Temperature & Humidity Sensor',
    partNumber: 'DHT11-4PIN',
    valueLabel: '3.3–5.5V • 1-Wire',
    category: 'Input',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const hasPrevPass = runtime.pinVoltages.vcc !== undefined;
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const powered = hasPrevPass ? vcc >= 3.0 && vcc <= 5.8 : true;
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `dht_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 2000, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    if (powered) {
      elements.push({
        kind: 'voltage_source',
        id: `dht_dat_${instance.instanceId}`,
        posNode: pinNetMap.data,
        negNode: pinNetMap.gnd,
        voltage: hasPrevPass ? Math.min(vcc, 4.2) : 4.2,
        seriesResistance: 4700,
        posPinId: 'data',
      });
    } else {
      elements.push({ kind: 'resistor', id: `dht_dat_off_${instance.instanceId}`, nodeA: pinNetMap.data, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'data' });
    }
    return elements;
  },
  getLiveReading: (runtime, props) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc >= 3.0 ? `${props.temperatureC}°C • ${props.humidityPct}%RH` : `Unpowered (${formatVoltage(vcc)})`,
      status: vcc > 5.5 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, connectedPins, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if (connectedPins.data && (!connectedPins.vcc || !connectedPins.gnd)) {
        diagnostics.push({
          id: `dht_pwr_${instance.instanceId}`,
          severity: 'error',
          title: 'DHT11 Needs Power & Ground',
          message: 'Pin 2 (DATA) is connected, but Pin 1 (VDD) and Pin 4 (GND) are not both wired.',
          fixHint: 'Connect Pin 1 (VDD) to 5V or 3.3V and Pin 4 (GND) to ground.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [
            { partInstanceId: instance.instanceId, pinId: 'vcc' },
            { partInstanceId: instance.instanceId, pinId: 'gnd' },
          ],
          wireIds: [],
        });
      }
      if (vcc > 5.5) {
        diagnostics.push({
          id: `dht_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'DHT11 Over-Voltage!',
          message: `Supply voltage (${formatVoltage(vcc)}) exceeds DHT11's 5.5V maximum rating.`,
          fixHint: 'Power the DHT11 from Arduino 5V or 3.3V, not a 9V battery.',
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
      {[18, 36, 54, 72].map((px, idx) => (
        <g key={px}>
          <line x1={px} y1="70" x2={px} y2="95" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
          <line x1={px} y1="70" x2={px} y2="95" stroke={idx === 0 ? '#f97316' : idx === 3 ? '#94a3b8' : '#cbd5e1'} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}
      <rect x="10" y="6" width="70" height="66" rx="4" fill="#0284c7" stroke="#0b0e14" strokeWidth="2.4" />
      <rect x="14" y="10" width="62" height="46" rx="2" fill="#0369a1" stroke="#0b0e14" strokeWidth="1.2" />
      {/* Signature perforated sensor grille */}
      <g fill="#0c4a6e" stroke="#0b0e14" strokeWidth="0.6">
        {[14, 24, 34, 44].map((gy) =>
          [19, 31, 43, 55, 67].map((gx) => <rect key={`${gx}-${gy}`} x={gx} y={gy} width="6" height="6" rx="1" />)
        )}
      </g>
      <text x="45" y="66" textAnchor="middle" fill="#f8fafc" fontSize="7.4" fontWeight="800" fontFamily="JetBrains Mono, monospace">
        DHT11 {instance.props.humidityPct}%
      </text>
      <text x="18" y="86" textAnchor="middle" fill="#fb923c" fontSize="5.8" fontWeight="800">1:VDD</text>
      <text x="36" y="86" textAnchor="middle" fill="#e2e8f0" fontSize="5.8" fontWeight="800">2:DAT</text>
      <text x="54" y="86" textAnchor="middle" fill="#64748b" fontSize="5.8" fontWeight="800">3:NC</text>
      <text x="72" y="86" textAnchor="middle" fill="#2dd4bf" fontSize="5.8" fontWeight="800">4:GND</text>
    </g>
  ),
};
