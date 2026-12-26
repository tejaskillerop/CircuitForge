import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vbus', name: 'VBUS +5V Power Output', shortLabel: 'VBS', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'cc1', name: 'CC1 Config Channel 1 (5.1kΩ)', shortLabel: 'CC1', type: 'passive' },
    { id: 'cc2', name: 'CC2 Config Channel 2 (5.1kΩ)', shortLabel: 'CC2', type: 'passive' },
    { id: 'd_pos', name: 'D+ USB 2.0 Differential +', shortLabel: 'D+', type: 'digital' },
    { id: 'd_neg', name: 'D- USB 2.0 Differential -', shortLabel: 'D-', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 16, pitch: 18 }
);

export const usbcBreakoutPart: PartDefinition = {
  id: 'usbc-breakout',
  name: 'USB Type-C 6-Pin 5V Breakout',
  category: 'power',
  subcategory: 'Connectors & Power Input',
  modelQuality: 'full',
  datasheetUrl: 'https://www.sparkfun.com/products/15100',
  description: '6-pin USB Type-C power/data receptacle breakout with onboard 5.1kΩ CC sink resistors & regulated 5V VBUS.',
  pinoutNote: 'Datasheet Ref: 6-Pin USB-C Breakout (VBUS, GND, CC1, CC2, D+, D-).',
  tags: ['usb-c', 'type-c', '5v', 'power', 'breakout', 'cc1'],
  width: 124,
  height: 88,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'USB Type-C 6-Pin Sink Breakout', partNumber: 'BOB-15100', valueLabel: '5.0V • 5.1kΩ CC', category: 'Connectors', approxCostUsd: 2.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.vbus && pinNetMap.gnd) {
      out.push({ kind: 'voltage_source', id: `usbc_v_${instance.instanceId}`, posNode: pinNetMap.vbus, negNode: pinNetMap.gnd, voltage: 5.0, seriesResistance: 0.15, posPinId: 'vbus', negPinId: 'gnd' });
    }
    if (pinNetMap.cc1 && pinNetMap.gnd) {
      out.push({ kind: 'resistor', id: `usbc_cc1_${instance.instanceId}`, nodeA: pinNetMap.cc1, nodeB: pinNetMap.gnd, resistance: 5100, pinAId: 'cc1', pinBId: 'gnd' });
    }
    if (pinNetMap.cc2 && pinNetMap.gnd) {
      out.push({ kind: 'resistor', id: `usbc_cc2_${instance.instanceId}`, nodeA: pinNetMap.cc2, nodeB: pinNetMap.gnd, resistance: 5100, pinAId: 'cc2', pinBId: 'gnd' });
    }
    return out;
  },
  checkerRules: [],
  getLiveReading: (runtime) => ({ label: `5.0V • ${Math.round(Math.abs(runtime.pinCurrents.vbus ?? 0) * 1000)}mA` }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={124} height={88} title="USB-C 5V" subtitle="5.1kΩ CC Sink" pcbColor="#b91c1c" chipLabel="USB-C" hasUsbC isRunning={isRunning} />
  ),
};
