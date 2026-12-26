import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC +12V Supply (Red)', shortLabel: '+', type: 'power', maxV: 14, optional: false },
    { id: 'gnd', name: 'GND Negative (Black)', shortLabel: '-', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 34, pitch: 32 }
);

export const peristalticPumpPart: PartDefinition = {
  id: 'peristaltic-pump',
  name: '12V DC Peristaltic Dosing Pump',
  category: 'output',
  subcategory: 'Motors & Actuators',
  modelQuality: 'full',
  datasheetUrl: 'https://www.adafruit.com/product/1150',
  description: 'Reversible 12V 3-roller peristaltic liquid dosing pump (~300mA) for hydroponics & chemistry.',
  pinoutNote: 'Datasheet Ref: 12V Peristaltic Dosing Pump (VCC+, GND-). Use L298N / MOSFET / relay driver.',
  tags: ['peristaltic', 'dosing', 'pump', '12v', 'hydroponics', 'fluid'],
  width: 106,
  height: 88,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: '12V Peristaltic Liquid Dosing Pump', partNumber: 'ADA-1150', valueLabel: '12V DC • 100mL/min', category: 'Actuators', approxCostUsd: 24.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.vcc || !pinNetMap.gnd) return [];
    return [{ kind: 'resistor', id: `ppump_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 36, pinAId: 'vcc', pinBId: 'gnd' }];
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'Peristaltic Pump', instanceId: instance.instanceId, pinNetMap, runtime, minV: 6, maxV: 14 })],
  getLiveReading: (runtime) => {
    const v = Math.abs((runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0));
    return { label: v >= 5 ? `Dosing (${Math.round(Math.abs(runtime.pinCurrents.vcc ?? 0) * 1000)}mA)` : 'Idle' };
  },
  renderSvg: ({ runtime, isRunning }) => {
    const v = Math.abs((runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0));
    return <IllustratedModuleBody width={106} height={88} title="DOSING" subtitle={v >= 5 ? 'PUMPING' : '12V 3-Roller'} pcbColor="#115e59" chipLabel="3-ROL" chipShape="can" isRunning={isRunning && v >= 5} />;
  },
};
