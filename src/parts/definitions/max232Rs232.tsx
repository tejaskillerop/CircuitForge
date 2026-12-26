import { PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildDualRowPins(
  [
    { id: 'vcc', name: 'VCC Logic (3.3V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND Common Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'txd', name: 'TXD TTL Transmit Out (→ MCU RX)', shortLabel: 'TXD', type: 'output' },
    { id: 'rxd', name: 'RXD TTL Receive In (← MCU TX)', shortLabel: 'RXD', type: 'digital' },
  ] as SimplePinSpec[],
  [
    { id: 'rs_tx', name: 'DB9 TX RS-232 Signal', shortLabel: '232T', type: 'output' },
    { id: 'rs_rx', name: 'DB9 RX RS-232 Signal', shortLabel: '232R', type: 'analog' },
  ] as SimplePinSpec[],
  134,
  20,
  20
);

export const max232Rs232Part: PartDefinition = {
  id: 'max232-rs232',
  name: 'MAX232 / MAX3232 RS-232 Converter',
  category: 'ic',
  subcategory: 'USB & Serial Bridges',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/max3232.pdf',
  description: 'DB9 female RS-232 to TTL UART level converter module with internal ±6V charge pump (simplified).',
  pinoutNote: 'Datasheet Ref: MAX3232 Breakout (VCC, GND, TXD, RXD TTL left; RS_TX, RS_RX DB9 right).',
  tags: ['max232', 'max3232', 'rs232', 'db9', 'serial', 'uart'],
  width: 134,
  height: 102,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'MAX3232 RS-232 to TTL DB9 Module', partNumber: 'MOD-MAX3232', valueLabel: '3–5.5V DB9 Serial', category: 'Interface', approxCostUsd: 2.1 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `max232_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1200, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MAX3232', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.vcc ?? 0) >= 3 ? 'RS-232 ±7V Pump Ready' : 'Off' }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={134} height={102} title="MAX3232" subtitle="DB9 RS-232" pcbColor="#1e3a8a" chipLabel="DB9-F" hasScrewTerminal isRunning={isRunning} />
  ),
};
