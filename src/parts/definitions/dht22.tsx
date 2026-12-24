import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

export interface Dht22Props extends Record<string, unknown> {
  temperatureC: number;
  humidityPct: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'vdd', name: 'Pin 1: VDD (3.3V–5.5V)', shortLabel: 'VDD', type: 'power', maxV: 5.5, optional: false },
    { id: 'data', name: 'Pin 2: DATA (1-Wire)', shortLabel: 'DAT', type: 'digital' },
    { id: 'nc', name: 'Pin 3: NC', shortLabel: 'NC', type: 'passive', optional: true },
    { id: 'gnd', name: 'Pin 4: GND', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 20, pitch: 22 }
);

export const dht22Part: PartDefinition<Dht22Props> = {
  id: 'dht22',
  name: 'DHT22 Temp & Humidity',
  category: 'input',
  description: 'High-accuracy AM2302/DHT22 digital temperature (-40 to 80°C) & humidity (0–100%) sensor.',
  pinoutNote: 'DHT22 4-pin datasheet: 1=VDD, 2=DATA, 3=NC, 4=GND. Simplified behavioral model.',
  tags: ['dht22', 'am2302', 'temperature', 'humidity', 'sensor'],
  width: 108,
  height: 88,
  defaultProps: { temperatureC: 24, humidityPct: 50 },
  propertySchema: [
    { key: 'temperatureC', label: 'Temperature (°C)', type: 'number', unit: '°C', min: -40, max: 80, step: 0.5 },
    { key: 'humidityPct', label: 'Humidity (%)', type: 'number', unit: '%', min: 0, max: 100, step: 1 },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: 'DHT22 / AM2302 Digital Temp & Humidity Sensor',
    partNumber: 'DHT22',
    valueLabel: '±0.5°C / 0–100% RH',
    category: 'Sensors',
    approxCostUsd: 3.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `dht22_${instance.instanceId}`, nodeA: pinNetMap.vdd, nodeB: pinNetMap.gnd, resistance: 2000, pinAId: 'vdd', pinBId: 'gnd' },
  ],
  getLiveReading: (_r, props) => ({ label: `${props.temperatureC ?? 24}°C • ${props.humidityPct ?? 50}%RH`, status: 'normal' }),
  renderSvg: ({ instance, isRunning }) => (
    <GrittyBoardBody width={108} height={88} title="DHT22" subtitle={`${String(instance.props.temperatureC ?? 24)}°C ${String(instance.props.humidityPct ?? 50)}%`} accent="#f8fafc" bodyFill="#334155" hasUsb={false} isRunning={isRunning} />
  ),
};
