import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC Pump + (3V–6V Red)', shortLabel: '+', type: 'power', maxV: 7.5, optional: false },
    { id: 'gnd', name: 'GND Pump - (Black)', shortLabel: '-', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 34, pitch: 32 }
);

export const waterPumpMiniPart: PartDefinition = {
  id: 'water-pump-mini',
  name: '5V Submersible Mini Water Pump',
  category: 'output',
  subcategory: 'Motors & Actuators',
  modelQuality: 'full',
  datasheetUrl: 'https://wiki.dfrobot.com/Immersion_Water_Pump_SKU_FIT0563',
  description: '3V–6V DC brushless/brushed micro submersible pump (~200mA) for plant irrigation & cooling loops.',
  pinoutNote: '2-lead pump (VCC+, GND-). Draw exceeds 40mA MCU GPIO limit — always drive via relay or MOSFET!',
  tags: ['pump', 'water', 'irrigation', '5v', 'plant', 'actuator'],
  width: 102,
  height: 88,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'Mini DC 3-6V Submersible Water Pump', partNumber: 'FIT0563', valueLabel: '3–6V • 120L/H', category: 'Actuators', approxCostUsd: 3.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.vcc || !pinNetMap.gnd) return [];
    return [{ kind: 'resistor', id: `wpump_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 22, pinAId: 'vcc', pinBId: 'gnd' }];
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'Mini Water Pump', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.5, maxV: 7.5 })],
  getLiveReading: (runtime) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return { label: v >= 2.5 ? `Pumping (${Math.round(Math.abs(runtime.pinCurrents.vcc ?? 0) * 1000)}mA)` : 'Off' };
  },
  renderSvg: ({ runtime, isRunning }) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return <IllustratedModuleBody width={102} height={88} title="H2O PUMP" subtitle={v >= 2.5 ? 'FLOW ON' : '3–6V 200mA'} pcbColor="#0369a1" chipLabel="ROTOR" chipShape="can" ledColor="#38bdf8" isRunning={isRunning && v >= 2.5} />;
  },
};
