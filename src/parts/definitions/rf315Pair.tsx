import { MnaElement, PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildDualRowPins(
  [
    { id: 'tx_vcc', name: 'TX VCC (3V–12V Transmitter)', shortLabel: 'TV+', type: 'power', maxV: 12, optional: false },
    { id: 'tx_gnd', name: 'TX GND Transmitter Ground', shortLabel: 'TGD', type: 'ground', optional: false },
    { id: 'tx_data', name: 'TX DATA ASK Modulation Input', shortLabel: 'TIN', type: 'digital' },
  ] as SimplePinSpec[],
  [
    { id: 'rx_vcc', name: 'RX VCC (5V Receiver)', shortLabel: 'RV+', type: 'power', maxV: 5.5, optional: false },
    { id: 'rx_gnd', name: 'RX GND Receiver Ground', shortLabel: 'RGD', type: 'ground', optional: false },
    { id: 'rx_data', name: 'RX DATA ASK Demodulated Out', shortLabel: 'ROT', type: 'output' },
  ] as SimplePinSpec[],
  136,
  24,
  24
);

export const rf315PairPart: PartDefinition = {
  id: 'rf315-pair',
  name: '315MHz ASK RF TX/RX Pair',
  category: 'ic',
  subcategory: 'Wireless & Comms',
  modelQuality: 'simplified',
  datasheetUrl: 'https://lastminuteengineers.com/433mhz-rf-transmitter-receiver-arduino-tutorial/',
  description: 'Matched 315MHz OOK/ASK transmitter (FS1000A) and superregenerative receiver pair (simplified).',
  pinoutNote: 'Datasheet Ref: FS1000A TX (VCC, GND, DATA) + XY-MK-5V RX (VCC, GND, DATA).',
  tags: ['315mhz', 'rf', 'ask', 'ook', 'wireless', 'remote', 'tx-rx'],
  width: 136,
  height: 98,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: '315MHz RF Link Transmitter & Receiver Kit', partNumber: 'RF-315-PAIR', valueLabel: '315MHz ASK OOK', category: 'Wireless', approxCostUsd: 1.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.tx_vcc && pinNetMap.tx_gnd) out.push({ kind: 'resistor', id: `rf315_tx_${instance.instanceId}`, nodeA: pinNetMap.tx_vcc, nodeB: pinNetMap.tx_gnd, resistance: 680, pinAId: 'tx_vcc', pinBId: 'tx_gnd' });
    if (pinNetMap.rx_vcc && pinNetMap.rx_gnd) out.push({ kind: 'resistor', id: `rf315_rx_${instance.instanceId}`, nodeA: pinNetMap.rx_vcc, nodeB: pinNetMap.rx_gnd, resistance: 950, pinAId: 'rx_vcc', pinBId: 'rx_gnd' });
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: '315MHz RX', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'rx_vcc', gndPin: 'rx_gnd', minV: 4.5, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: `TX ${(runtime.pinVoltages.tx_vcc ?? 0).toFixed(1)}V • RX ${(runtime.pinVoltages.rx_vcc ?? 0).toFixed(1)}V` }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={136} height={98} title="315MHz" subtitle="ASK TX+RX" pcbColor="#15803d" chipLabel="R315A" hasAntenna isRunning={isRunning} />
  ),
};
