import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'dtr', name: 'DTR Auto-Reset Output', shortLabel: 'DTR', type: 'output' },
    { id: 'rxd', name: 'RXD Serial Data Input', shortLabel: 'RXD', type: 'digital' },
    { id: 'txd', name: 'TXD Serial Data Output', shortLabel: 'TXD', type: 'output' },
    { id: 'vcc', name: 'VCC 5V Supply Output', shortLabel: 'VCC', type: 'power', maxV: 5.5 },
    { id: 'v3_3', name: '3V3 Internal Regulator Out', shortLabel: '3V3', type: 'power', maxV: 3.6 },
    { id: 'gnd', name: 'GND Common Ground', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 16, pitch: 18 }
);

export const ch340gUartPart: PartDefinition = {
  id: 'ch340g-uart',
  name: 'CH340G USB-to-TTL Serial Adapter',
  category: 'ic',
  subcategory: 'USB & Serial Bridges',
  modelQuality: 'simplified',
  datasheetUrl: 'https://cdn.sparkfun.com/datasheets/Dev/Arduino/Other/CH340DS1.PDF',
  description: 'WCH CH340G USB-UART adapter with dual 5V & 3.3V outputs and DTR programming pulse.',
  pinoutNote: 'Datasheet Ref: CH340G 6-pin (DTR, RXD, TXD, VCC 5V, 3V3, GND).',
  tags: ['ch340', 'ch340g', 'usb-ttl', 'serial', 'uart', 'programmer'],
  width: 128,
  height: 90,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'CH340G USB-TTL Serial Converter', partNumber: 'MOD-CH340G', valueLabel: '3.3V/5V USB-UART', category: 'Interface', approxCostUsd: 1.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.vcc && pinNetMap.gnd) out.push({ kind: 'voltage_source', id: `ch340_5_${instance.instanceId}`, posNode: pinNetMap.vcc, negNode: pinNetMap.gnd, voltage: 5.0, seriesResistance: 0.2, posPinId: 'vcc', negPinId: 'gnd' });
    if (pinNetMap.v3_3 && pinNetMap.gnd) out.push({ kind: 'voltage_source', id: `ch340_3_${instance.instanceId}`, posNode: pinNetMap.v3_3, negNode: pinNetMap.gnd, voltage: 3.3, seriesResistance: 0.5, posPinId: 'v3_3', negPinId: 'gnd' });
    return out;
  },
  checkerRules: [],
  getLiveReading: () => ({ label: 'CH340G Serial Active' }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={128} height={90} title="CH340G" subtitle="USB-TTL Bridge" pcbColor="#1d4ed8" chipLabel="CH340G" hasUsbC isRunning={isRunning} />
  ),
};
