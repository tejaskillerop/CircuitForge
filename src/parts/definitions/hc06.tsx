import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.6V–6V)', shortLabel: 'VCC', type: 'power', maxV: 6, optional: false },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'txd', name: 'TXD (3.3V UART Out)', shortLabel: 'TXD', type: 'output' },
    { id: 'rxd', name: 'RXD (3.3V UART In)', shortLabel: 'RXD', type: 'digital', maxV: 3.6 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 20, pitch: 22 }
);

export const hc06Part: PartDefinition = {
  id: 'hc06',
  name: 'HC-06 Bluetooth Slave',
  category: 'ic',
  description: '4-pin Bluetooth 2.0 SPP slave serial module (9600 baud UART; RXD is 3.3V!).',
  pinoutNote: 'HC-06 4-pin module: VCC (3.6–6V), GND, TXD, RXD (3.3V logic — divide 5V TX down!). Simplified model.',
  tags: ['hc06', 'bluetooth', 'uart', 'wireless', 'comm'],
  width: 108,
  height: 96,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'HC-06 Bluetooth Serial Slave Module',
    partNumber: 'HC-06-4P',
    valueLabel: 'BT 2.0 SPP / 9600bps',
    category: 'Communication',
    approxCostUsd: 4.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `hc06_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 180, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: () => ({ label: 'BT Slave (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={108} height={96} title="HC-06" subtitle="BT SLAVE 4P" accent="#38bdf8" bodyFill="#172542" hasUsb={false} isRunning={isRunning} />
  ),
};
