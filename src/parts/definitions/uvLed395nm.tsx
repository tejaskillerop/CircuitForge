import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'anode', name: 'Anode (+, Long Lead)', shortLabel: '+', type: 'passive', optional: false, requiresSeriesResistor: true },
    { id: 'cathode', name: 'Cathode (-, Flat Side)', shortLabel: '-', type: 'passive', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 70, startOffset: 24, pitch: 26 }
);

export const uvLed395nmPart: PartDefinition = {
  id: 'uv-led-395nm',
  name: '395nm Ultraviolet (UV) LED',
  category: 'output',
  subcategory: 'LEDs & Opto',
  modelQuality: 'full',
  datasheetUrl: 'https://www.vishay.com/docs/84315/vlmu3100.pdf',
  description: '5mm 395nm UV InGaN LED (Vf = 3.3V, 20mA safe current, solved cleanly in MNA).',
  pinoutNote: 'Datasheet Ref: 5mm 395nm UV LED (Anode +, Cathode -). Use a current-limiting resistor!',
  tags: ['uv', 'led', 'ultraviolet', '395nm', 'blacklight', 'diode'],
  width: 76,
  height: 70,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: '5mm 395nm UV Ultraviolet LED', partNumber: 'LED-UV-395NM', valueLabel: '395nm • Vf 3.3V 20mA', category: 'Optoelectronics', approxCostUsd: 0.45 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.anode || !pinNetMap.cathode) return [];
    return [{ kind: 'diode', id: `uvled_${instance.instanceId}`, anodeNode: pinNetMap.anode, cathodeNode: pinNetMap.cathode, forwardVoltage: 3.3, onResistance: 14, anodePinId: 'anode', cathodePinId: 'cathode' }];
  },
  checkerRules: [],
  getLiveReading: (runtime) => {
    const ma = (runtime.pinCurrents.anode ?? 0) * 1000;
    return { label: ma > 32 ? `BURNED OUT (${ma.toFixed(0)}mA)` : ma > 1 ? `UV Glow (${ma.toFixed(1)}mA)` : 'UV Off', status: ma > 32 ? 'danger' : 'normal', burnedOut: ma > 32 };
  },
  renderSvg: ({ runtime, isRunning }) => {
    const ma = (runtime.pinCurrents.anode ?? 0) * 1000;
    return <IllustratedDiscreteBody shape="disc" label="395nm" subLabel="UV LED" bodyColor={isRunning && ma > 1 ? '#7e22ce' : '#3b0764'} width={76} height={70} />;
  },
};
