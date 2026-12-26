import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND Reference Probe Clip', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'tx_tap', name: 'TX Spy Probe Grabber', shortLabel: 'TXP', type: 'analog' },
    { id: 'rx_tap', name: 'RX Spy Probe Grabber', shortLabel: 'RXP', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 84, startOffset: 24, pitch: 24 }
);

export const usbSerialProbePart: PartDefinition = {
  id: 'usb-serial-probe',
  name: 'USB-UART Serial Line Spy Probe',
  category: 'input',
  subcategory: 'Lab Tools & Probes',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.sparkfun.com/tutorials/215',
  description: 'High-impedance passive UART TX/RX bus sniffer probe displaying live DC idle/mark voltages.',
  pinoutNote: 'Bench Probe (GND, TX_TAP, RX_TAP). 100kΩ high-Z tap never loads target bus.',
  tags: ['probe', 'uart', 'serial', 'sniffer', 'debugger', 'lab-tool'],
  width: 98,
  height: 84,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'Passive UART Line Spy Cable Set', partNumber: 'TOL-PROBE-UART', valueLabel: '100kΩ TX/RX Tap', category: 'Lab Gear', approxCostUsd: 8.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.tx_tap && pinNetMap.gnd) out.push({ kind: 'resistor', id: `spyu_tx_${instance.instanceId}`, nodeA: pinNetMap.tx_tap, nodeB: pinNetMap.gnd, resistance: 100000, pinAId: 'tx_tap', pinBId: 'gnd' });
    if (pinNetMap.rx_tap && pinNetMap.gnd) out.push({ kind: 'resistor', id: `spyu_rx_${instance.instanceId}`, nodeA: pinNetMap.rx_tap, nodeB: pinNetMap.gnd, resistance: 100000, pinAId: 'rx_tap', pinBId: 'gnd' });
    return out;
  },
  checkerRules: [],
  getLiveReading: (runtime) => ({ label: `TX ${(runtime.pinVoltages.tx_tap ?? 0).toFixed(1)}V • RX ${(runtime.pinVoltages.rx_tap ?? 0).toFixed(1)}V` }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={98} height={84} title="UART SPY" subtitle="TX/RX Probe" pcbColor="#334155" chipLabel="USB SPY" hasUsbC isRunning={isRunning} />
  ),
};
