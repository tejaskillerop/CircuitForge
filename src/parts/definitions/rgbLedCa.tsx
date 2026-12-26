import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

export const rgbLedCaPart: PartDefinition = {
  id: 'rgb-led-ca',
  name: 'RGB LED (Common Anode +)',
  category: 'output',
  subcategory: 'LEDs & Opto',
  modelQuality: 'full',
  datasheetUrl: 'https://cdn.sparkfun.com/datasheets/Components/LED/COM-00105-YSL-R596CR3G4B5C-C10.pdf',
  description: '4-pin common-anode (+) 5mm RGB LED (R-, Common +, G-, B-) solved with 3 real MNA diodes.',
  pinoutNote: '5mm Common-Anode RGB LED: 1=R(-), 2=Common Anode(+), 3=G(-), 4=B(-). Active-LOW sinking!',
  tags: ['rgb', 'led', 'common-anode', 'tri-color', 'active-low'],
  width: 84,
  height: 76,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'r', name: 'Pin 1: Red Cathode (-)', shortLabel: 'R-', x: 18, y: 76, side: 'bottom', electricalType: 'passive', requiresSeriesResistor: true },
    { id: 'anode', name: 'Pin 2: Common Anode (+ Longest Leg)', shortLabel: '+', x: 32, y: 76, side: 'bottom', electricalType: 'power' },
    { id: 'g', name: 'Pin 3: Green Cathode (-)', shortLabel: 'G-', x: 48, y: 76, side: 'bottom', electricalType: 'passive', requiresSeriesResistor: true },
    { id: 'b', name: 'Pin 4: Blue Cathode (-)', shortLabel: 'B-', x: 64, y: 76, side: 'bottom', electricalType: 'passive', requiresSeriesResistor: true },
  ],
  bomSpec: () => ({ partName: '5mm Common-Anode RGB LED', partNumber: 'COM-10821', valueLabel: 'Common + • R/G/B', category: 'LEDs & Displays', approxCostUsd: 0.25 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'diode', id: `rgbca_r_${instance.instanceId}`, anodeNode: pinNetMap.anode, cathodeNode: pinNetMap.r, forwardVoltage: 2.0, onResistance: 15, anodePinId: 'anode', cathodePinId: 'r' },
    { kind: 'diode', id: `rgbca_g_${instance.instanceId}`, anodeNode: pinNetMap.anode, cathodeNode: pinNetMap.g, forwardVoltage: 3.0, onResistance: 15, anodePinId: 'anode', cathodePinId: 'g' },
    { kind: 'diode', id: `rgbca_b_${instance.instanceId}`, anodeNode: pinNetMap.anode, cathodeNode: pinNetMap.b, forwardVoltage: 3.0, onResistance: 15, anodePinId: 'anode', cathodePinId: 'b' },
  ],
  getLiveReading: (runtime) => {
    const ir = Math.abs(runtime.pinCurrents.r ?? 0);
    const ig = Math.abs(runtime.pinCurrents.g ?? 0);
    const ib = Math.abs(runtime.pinCurrents.b ?? 0);
    return { label: `R:${formatCurrent(ir)} G:${formatCurrent(ig)} B:${formatCurrent(ib)}`, status: Math.max(ir, ig, ib) > 0.03 ? 'danger' : 'normal' };
  },
  renderSvg: ({ runtime, isRunning }) => {
    const ir = isRunning ? Math.min(1, Math.abs(runtime.pinCurrents.r ?? 0) / 0.02) : 0;
    const ig = isRunning ? Math.min(1, Math.abs(runtime.pinCurrents.g ?? 0) / 0.02) : 0;
    const ib = isRunning ? Math.min(1, Math.abs(runtime.pinCurrents.b ?? 0) / 0.02) : 0;
    const col = ir + ig + ib > 0.08 ? `rgb(${Math.round(ir * 255)},${Math.round(ig * 255)},${Math.round(ib * 255)})` : '#334155';
    return <IllustratedDiscreteBody shape="disc" label="RGB+" subLabel="CA" bodyColor={col} width={84} height={76} />;
  },
};
