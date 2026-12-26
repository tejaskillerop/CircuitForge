import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'dtr', name: 'DTR Auto-Reset Pulse', shortLabel: 'DTR', type: 'output' },
    { id: 'rxd', name: 'RXD Receive In (3.3V Logic)', shortLabel: 'RXD', type: 'digital', maxV: 3.6 },
    { id: 'txd', name: 'TXD Transmit Out (3.3V Logic)', shortLabel: 'TXD', type: 'output', maxV: 3.6 },
    { id: 'v5', name: '5V USB VBUS Power Output', shortLabel: '5V', type: 'power', maxV: 5.5 },
    { id: 'gnd', name: 'GND Common Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'v3_3', name: '3V3 Regulated Output (~100mA)', shortLabel: '3V3', type: 'power', maxV: 3.6 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 16, pitch: 18 }
);

export const cp2102UartPart: PartDefinition = {
  id: 'cp2102-uart',
  name: 'CP2102 USB-to-UART TTL Bridge',
  category: 'ic',
  subcategory: 'USB & Serial Bridges',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.silabs.com/documents/public/data-sheets/CP2102-9.pdf',
  description: 'Silicon Labs CP2102 USB-UART 6-pin module outputting both 5V VBUS and 3.3V regulated supply.',
  pinoutNote: 'Datasheet Ref: CP2102 6-pin (DTR, RXD, TXD, 5V, GND, 3V3). UART signals are 3.3V.',
  tags: ['cp2102', 'usb-uart', 'ttl', 'serial', 'silabs', 'esp32'],
  width: 128,
  height: 90,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'CP2102 6-Pin USB-UART Bridge', partNumber: 'MOD-CP2102', valueLabel: '3.3V/5V USB TTL', category: 'Interface', approxCostUsd: 2.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.v5 && pinNetMap.gnd) out.push({ kind: 'voltage_source', id: `cp21_5_${instance.instanceId}`, posNode: pinNetMap.v5, negNode: pinNetMap.gnd, voltage: 5.0, seriesResistance: 0.2, posPinId: 'v5', negPinId: 'gnd' });
    if (pinNetMap.v3_3 && pinNetMap.gnd) out.push({ kind: 'voltage_source', id: `cp21_3_${instance.instanceId}`, posNode: pinNetMap.v3_3, negNode: pinNetMap.gnd, voltage: 3.3, seriesResistance: 0.4, posPinId: 'v3_3', negPinId: 'gnd' });
    return out;
  },
  checkerRules: [],
  getLiveReading: () => ({ label: 'USB-UART 3.3V & 5V Ready' }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={128} height={90} title="CP2102" subtitle="USB-UART 3V3/5V" pcbColor="#b91c1c" chipLabel="CP2102" hasUsbC isRunning={isRunning} />
  ),
};
