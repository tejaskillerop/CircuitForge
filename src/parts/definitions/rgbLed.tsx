import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const rgbLedPart: PartDefinition = {
  id: 'rgb-led',
  name: 'RGB LED (Common Cathode)',
  category: 'output',
  description: '4-pin common-cathode RGB LED (R, GND Cathode, G, B) mixing live red/green/blue glow.',
  pinoutNote: '5mm Common-Cathode RGB LED (left-to-right): 1 = Red, 2 = Common Cathode (- longest leg), 3 = Green, 4 = Blue. Needs a resistor per color channel!',
  tags: ['rgb', 'led', 'tri-color', 'output'],
  model3d: { kind: 'rgb-led' },
  width: 84,
  height: 76,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'r', name: 'Pin 1: Red Anode (~2.0V)', shortLabel: 'R', x: 18, y: 76, side: 'bottom', electricalType: 'passive', requiresSeriesResistor: true },
    { id: 'cathode', name: 'Pin 2: Common Cathode (-)', shortLabel: 'GND', x: 32, y: 76, side: 'bottom', electricalType: 'ground' },
    { id: 'g', name: 'Pin 3: Green Anode (~3.0V)', shortLabel: 'G', x: 48, y: 76, side: 'bottom', electricalType: 'passive', requiresSeriesResistor: true },
    { id: 'b', name: 'Pin 4: Blue Anode (~3.0V)', shortLabel: 'B', x: 64, y: 76, side: 'bottom', electricalType: 'passive', requiresSeriesResistor: true },
  ],
  bomSpec: () => ({
    partName: '5mm Common-Cathode RGB LED',
    partNumber: 'LED-RGB-5MM-CC',
    valueLabel: 'R:2V G/B:3V @ 20mA',
    category: 'LEDs & Displays',
    approxCostUsd: 0.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'diode', id: `rgb_r_${instance.instanceId}`, anodeNode: pinNetMap.r, cathodeNode: pinNetMap.cathode, forwardVoltage: 2.0, onResistance: 15, anodePinId: 'r', cathodePinId: 'cathode' },
    { kind: 'diode', id: `rgb_g_${instance.instanceId}`, anodeNode: pinNetMap.g, cathodeNode: pinNetMap.cathode, forwardVoltage: 3.0, onResistance: 15, anodePinId: 'g', cathodePinId: 'cathode' },
    { kind: 'diode', id: `rgb_b_${instance.instanceId}`, anodeNode: pinNetMap.b, cathodeNode: pinNetMap.cathode, forwardVoltage: 3.0, onResistance: 15, anodePinId: 'b', cathodePinId: 'cathode' },
  ],
  getLiveReading: (runtime) => {
    const ir = Math.max(0, runtime.pinCurrents.r ?? 0);
    const ig = Math.max(0, runtime.pinCurrents.g ?? 0);
    const ib = Math.max(0, runtime.pinCurrents.b ?? 0);
    return { label: `R:${formatCurrent(ir)} G:${formatCurrent(ig)} B:${formatCurrent(ib)}`, status: Math.max(ir, ig, ib) > 0.03 ? 'danger' : 'normal' };
  },
  renderSvg: ({ runtime, isRunning }) => {
    const ir = isRunning ? Math.min(1, Math.max(0, (runtime.pinCurrents.r ?? 0) / 0.02)) : 0;
    const ig = isRunning ? Math.min(1, Math.max(0, (runtime.pinCurrents.g ?? 0) / 0.02)) : 0;
    const ib = isRunning ? Math.min(1, Math.max(0, (runtime.pinCurrents.b ?? 0) / 0.02)) : 0;
    const r = Math.round(ir * 255);
    const g = Math.round(ig * 255);
    const b = Math.round(ib * 255);
    const lit = r + g + b > 10;
    return (
      <g>
        {[18, 32, 48, 64].map((x) => (
          <line key={x} x1={x} y1={48} x2={x} y2={76} stroke="#fb923c" strokeWidth={2.5} />
        ))}
        <path d="M 24 46 L 24 26 A 18 18 0 0 1 60 26 L 60 46 Z" fill={lit ? `rgb(${r},${g},${b})` : '#cbd5e1'} fillOpacity={lit ? 0.9 : 0.35} stroke="#0f172a" strokeWidth={2.2} />
        <rect x={20} y={44} width={44} height={7} rx={2} fill="#334155" stroke="#0f172a" strokeWidth={1.6} />
      </g>
    );
  },
};
