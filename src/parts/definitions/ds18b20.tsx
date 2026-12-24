import { PartDefinition } from '../types';

export interface Ds18b20Props extends Record<string, unknown> {
  temperatureC: number;
}

export const ds18b20Part: PartDefinition<Ds18b20Props> = {
  id: 'ds18b20',
  name: 'DS18B20 1-Wire Temp Sensor',
  category: 'input',
  description: 'Digital 1-Wire programmable temperature sensor in TO-92 (-55°C to +125°C, ±0.5°C).',
  pinoutNote: 'Maxim DS18B20 TO-92 flat-face front view: 1 = GND, 2 = DQ (1-Wire Data), 3 = VDD (3.0V–5.5V). Simplified model.',
  tags: ['ds18b20', '1-wire', 'temperature', 'waterproof', 'to-92', 'sensor'],
  width: 82,
  height: 76,
  defaultProps: { temperatureC: 25 },
  propertySchema: [{ key: 'temperatureC', label: 'Temperature (°C)', type: 'number', unit: '°C', min: -55, max: 125, step: 0.5 }],
  pins: [
    { id: 'gnd', name: 'Pin 1: GND', shortLabel: 'GND', x: 21, y: 76, side: 'bottom', electricalType: 'ground', optional: false },
    { id: 'dq', name: 'Pin 2: DQ (1-Wire Data)', shortLabel: 'DQ', x: 41, y: 76, side: 'bottom', electricalType: 'digital' },
    { id: 'vdd', name: 'Pin 3: VDD (3.0V–5.5V)', shortLabel: 'VDD', x: 61, y: 76, side: 'bottom', electricalType: 'power', maxVoltage: 5.5, optional: false },
  ],
  bomSpec: () => ({
    partName: 'DS18B20 1-Wire Digital Thermometer (TO-92)',
    partNumber: 'DS18B20+',
    valueLabel: '-55 to +125°C 1-Wire',
    category: 'Sensors',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `18b20_${instance.instanceId}`, nodeA: pinNetMap.vdd, nodeB: pinNetMap.gnd, resistance: 3000, pinAId: 'vdd', pinBId: 'gnd' },
  ],
  getLiveReading: (_r, props) => ({ label: `${props.temperatureC ?? 25}°C (1-Wire)`, status: 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      {[21, 41, 61].map((x) => (
        <line key={x} x1={x} y1={48} x2={x} y2={76} stroke="#fb923c" strokeWidth={2.6} />
      ))}
      <path d="M 18 48 L 18 22 A 23 18 0 0 1 64 22 L 64 48 Z" fill="#18181b" stroke="#0f172a" strokeWidth={2.2} />
      <text x={41} y={35} textAnchor="middle" fill="#f8fafc" fontSize={7} fontWeight={800} fontFamily="JetBrains Mono, monospace">18B20</text>
      <text x={41} y={44} textAnchor="middle" fill="#38bdf8" fontSize={6} fontFamily="JetBrains Mono, monospace">{String(instance.props.temperatureC ?? 25)}°C</text>
    </g>
  ),
};
