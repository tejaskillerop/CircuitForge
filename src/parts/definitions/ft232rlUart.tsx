import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'dtr', name: 'DTR Auto-Reset Pulse (GRN)', shortLabel: 'DTR', type: 'output' },
    { id: 'txo', name: 'TXO UART Data Out (→ MCU RX)', shortLabel: 'TXO', type: 'output' },
    { id: 'rxi', name: 'RXI UART Data In (← MCU TX)', shortLabel: 'RXI', type: 'digital' },
    { id: 'vcc', name: 'VCC Target Power (5V/3.3V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'cts', name: 'CTS Clear-To-Send (Tie GND)', shortLabel: 'CTS', type: 'digital' },
    { id: 'gnd', name: 'GND Common Ground (BLK)', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 16, pitch: 18 }
);

export const ft232rlUartPart: PartDefinition<{ logicVolts: number }> = {
  id: 'ft232rl-uart',
  name: 'FT232RL FTDI USB-Serial Programmer',
  category: 'ic',
  subcategory: 'USB & Serial Bridges',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.sparkfun.com/products/9716',
  description: 'Standard 6-pin FTDI FT232RL USB-UART adapter matching Arduino Pro Mini header (DTR..GND).',
  pinoutNote: 'Datasheet Ref: SparkFun FTDI Basic (DTR, TXO, RXI, VCC, CTS, GND).',
  tags: ['ft232rl', 'ftdi', 'usb-serial', 'uart', 'programmer', 'pro-mini'],
  width: 128,
  height: 90,
  defaultProps: { logicVolts: 5 },
  propertySchema: [{ key: 'logicVolts', label: 'VCC/Logic Level (3.3 or 5V)', type: 'number', min: 3.3, max: 5, step: 1.7 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'FT232RL FTDI USB-to-TTL Adapter', partNumber: 'DEV-09716', valueLabel: '3.3V/5V Selectable', category: 'Interface', approxCostUsd: 6.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.vcc || !pinNetMap.gnd) return [];
    const v = Number(instance.props.logicVolts ?? 5) < 4 ? 3.3 : 5.0;
    return [{ kind: 'voltage_source', id: `ft232_v_${instance.instanceId}`, posNode: pinNetMap.vcc, negNode: pinNetMap.gnd, voltage: v, seriesResistance: 0.25, posPinId: 'vcc', negPinId: 'gnd' }];
  },
  checkerRules: [],
  getLiveReading: (_r, props) => ({ label: `FTDI ${Number(props.logicVolts ?? 5) < 4 ? '3.3V' : '5.0V'} Ready` }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={128} height={90} title="FT232RL" subtitle={`FTDI ${Number(instance.props.logicVolts ?? 5) < 4 ? '3V3' : '5V'}`} pcbColor="#b91c1c" chipLabel="FT232RL" hasUsbC isRunning={isRunning} />
  ),
};
