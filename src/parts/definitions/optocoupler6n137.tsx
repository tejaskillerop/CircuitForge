import { MnaElement, PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'nc1', name: 'Pin 1: NC', shortLabel: 'NC', type: 'passive', optional: true },
    { id: 'anode', name: 'Pin 2: Input LED Anode (+)', shortLabel: 'A', type: 'passive', optional: false, requiresSeriesResistor: true },
    { id: 'cathode', name: 'Pin 3: Input LED Cathode (-)', shortLabel: 'K', type: 'ground', optional: false },
    { id: 'nc4', name: 'Pin 4: NC', shortLabel: 'NC', type: 'passive', optional: true },
  ] as SimplePinSpec[],
  [
    { id: 'gnd', name: 'Pin 5: Output GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vo', name: 'Pin 6: Open-Drain Logic Out (Pull-Up!)', shortLabel: 'VO', type: 'output' },
    { id: 've', name: 'Pin 7: VE Output Enable (Tie VCC)', shortLabel: 'VE', type: 'digital' },
    { id: 'vcc', name: 'Pin 8: VCC +5V Logic Supply', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
  ] as SimplePinSpec[],
  84,
  18,
  16
);

export const optocoupler6n137Part: PartDefinition = {
  id: 'optocoupler-6n137',
  name: '6N137 10Mbps High-Speed Optocoupler',
  category: 'ic',
  subcategory: 'Drivers & Expanders',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.vishay.com/docs/84732/6n137.pdf',
  description: 'High-speed 10MBd open-drain CMOS logic optocoupler for MIDI, DMX & isolated SPI/UART (DIP-8).',
  pinoutNote: 'Datasheet Ref: 6N137 DIP-8 (NC, A, K, NC left; GND, VO, VE, VCC right). Add pull-up on VO!',
  tags: ['6n137', 'optocoupler', 'high-speed', '10mbps', 'midi', 'dmx', 'dip8'],
  width: 84,
  height: 84,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: '6N137 10MBd High-Speed Logic Opto', partNumber: '6N137', valueLabel: '10Mbps Open-Drain DIP-8', category: 'ICs & Logic', approxCostUsd: 0.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.anode && pinNetMap.cathode) out.push({ kind: 'diode', id: `6n137_led_${instance.instanceId}`, anodeNode: pinNetMap.anode, cathodeNode: pinNetMap.cathode, forwardVoltage: 1.4, onResistance: 15, anodePinId: 'anode', cathodePinId: 'cathode' });
    if (pinNetMap.vcc && pinNetMap.gnd) out.push({ kind: 'resistor', id: `6n137_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1100, pinAId: 'vcc', pinBId: 'gnd' });
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: '6N137', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: `Iled ${(Math.max(0, runtime.pinCurrents.anode ?? 0) * 1000).toFixed(1)}mA` }),
  renderSvg: () => <GrittyDipIcBody width={84} height={84} title="6N137" subtitle="10MBd OPTO" />,
};
