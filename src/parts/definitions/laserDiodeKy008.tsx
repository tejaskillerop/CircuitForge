import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'signal', name: 'S Signal + (5V)', shortLabel: 'S', type: 'digital', optional: false },
    { id: 'mid_nc', name: 'Middle Pin (Not Connected on most PCBs)', shortLabel: 'NC', type: 'passive', optional: true },
    { id: 'gnd', name: '- GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 26, pitch: 24 }
);

export const laserDiodeKy008Part: PartDefinition = {
  id: 'laser-diode-ky008',
  name: 'KY-008 650nm Red Laser Diode Module',
  category: 'output',
  subcategory: 'LEDs & Opto',
  modelQuality: 'full',
  datasheetUrl: 'https://arduinomodules.info/ky-008-laser-transmitter-module/',
  description: '5V 5mW 650nm coherent red laser transmitter breakout with onboard series resistor (~30mA at 5V).',
  pinoutNote: 'Datasheet Ref: KY-008 (S Signal+, Middle NC, GND -). Do not stare directly into beam!',
  tags: ['ky-008', 'laser', '650nm', 'diode', 'optics', 'tripwire'],
  width: 102,
  height: 88,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'KY-008 650nm 5V Red Laser Module', partNumber: 'KY-008', valueLabel: '650nm 5mW 30mA', category: 'Optoelectronics', approxCostUsd: 1.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.signal || !pinNetMap.gnd) return [];
    return [{ kind: 'diode', id: `ky008_${instance.instanceId}`, anodeNode: pinNetMap.signal, cathodeNode: pinNetMap.gnd, forwardVoltage: 2.2, onResistance: 95, anodePinId: 'signal', cathodePinId: 'gnd' }];
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'KY-008 Laser', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'signal', minV: 3.3, maxV: 5.5 })],
  getLiveReading: (runtime) => {
    const ma = (runtime.pinCurrents.signal ?? 0) * 1000;
    return { label: ma > 8 ? `LASER ON (${ma.toFixed(0)}mA)` : 'Laser Off' };
  },
  renderSvg: ({ runtime, isRunning }) => {
    const on = isRunning && (runtime.pinCurrents.signal ?? 0) > 0.008;
    return <IllustratedModuleBody width={102} height={88} title="KY-008" subtitle={on ? 'BEAM ON' : '650nm 5mW'} pcbColor="#111827" chipLabel="LASER" ledColor="#ef4444" isRunning={on} />;
  },
};
