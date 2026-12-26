import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vbus', name: 'VBUS +5V Power (Pin 1)', shortLabel: '5V', type: 'power', maxV: 5.5, optional: false },
    { id: 'd_neg', name: 'D- Data Negative (Pin 2)', shortLabel: 'D-', type: 'digital' },
    { id: 'd_pos', name: 'D+ Data Positive (Pin 3)', shortLabel: 'D+', type: 'digital' },
    { id: 'gnd', name: 'GND Ground (Pin 4)', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 86, startOffset: 22, pitch: 22 }
);

export const usbAPowerPart: PartDefinition = {
  id: 'usb-a-power',
  name: 'USB Type-A 4-Pin 5V Breakout',
  category: 'power',
  subcategory: 'Connectors & Power Input',
  modelQuality: 'full',
  datasheetUrl: 'https://www.sparkfun.com/products/12700',
  description: 'Standard USB 2.0 Type-A 4-pin power/data breakout providing 5.0V on VBUS.',
  pinoutNote: 'Datasheet Ref: USB 2.0 Standard A (1: VBUS, 2: D-, 3: D+, 4: GND).',
  tags: ['usb-a', '5v', 'power', 'breakout', 'connector'],
  width: 112,
  height: 86,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'USB Type-A Breakout Module', partNumber: 'BOB-12700', valueLabel: '5.0V USB 2.0', category: 'Connectors', approxCostUsd: 1.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.vbus || !pinNetMap.gnd) return [];
    return [{ kind: 'voltage_source', id: `usba_${instance.instanceId}`, posNode: pinNetMap.vbus, negNode: pinNetMap.gnd, voltage: 5.0, seriesResistance: 0.2, posPinId: 'vbus', negPinId: 'gnd' }];
  },
  checkerRules: [],
  getLiveReading: (runtime) => ({ label: `5.0V • ${Math.round(Math.abs(runtime.pinCurrents.vbus ?? 0) * 1000)}mA` }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={112} height={86} title="USB-A" subtitle="5V 500mA" pcbColor="#1e293b" chipLabel="USB2.0" hasUsbC isRunning={isRunning} />
  ),
};
