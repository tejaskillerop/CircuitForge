import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const PINS = buildSingleRowPins(
  [
    { id: 'net', name: 'NET (External Antenna)', shortLabel: 'ANT', type: 'passive', optional: true },
    { id: 'vcc', name: 'VCC (3.4V–4.4V, 2A Peak!)', shortLabel: '4V', type: 'power', maxV: 4.5, optional: false },
    { id: 'rst', name: 'RST (Reset)', shortLabel: 'RST', type: 'digital', maxV: 3.3 },
    { id: 'rxd', name: 'RXD (UART In, 2.8V)', shortLabel: 'RX', type: 'digital', maxV: 3.3 },
    { id: 'txd', name: 'TXD (UART Out, 2.8V)', shortLabel: 'TX', type: 'output' },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'ring', name: 'RING (Call/SMS Interrupt)', shortLabel: 'RI', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 16, pitch: 18 }
);

export const sim800lPart: PartDefinition = {
  id: 'sim800l',
  name: 'SIM800L GSM/GPRS Module',
  category: 'ic',
  description: 'Quad-band 2G cellular GSM/GPRS module (requires 3.7–4.2V @ 2A peak — NOT 5V!).',
  pinoutNote: 'SIM800L red 7-pin breakout: NET, VCC (3.4–4.4V!), RST, RXD, TXD, GND, RING. Simplified model.',
  tags: ['sim800l', 'gsm', 'gprs', 'cellular', 'sms', 'iot'],
  width: 142,
  height: 96,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'SIM800L GSM/GPRS Cellular Module',
    partNumber: 'SIM800L-RED',
    valueLabel: '3.7–4.2V / 2A Peak',
    category: 'Communication',
    approxCostUsd: 4.8,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `sim8_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 45, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: () => ({ label: 'GSM 3.7–4.2V (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={142} height={96} title="SIM800L" subtitle="GSM 4.0V 2A" accent="#facc15" bodyFill="#3b161e" hasUsb={false} isRunning={isRunning} />
  ),
};
