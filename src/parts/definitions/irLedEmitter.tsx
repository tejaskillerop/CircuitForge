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

export const irLedEmitterPart: PartDefinition = {
  id: 'ir-led-emitter',
  name: '940nm Infrared Emitter LED (TSAL6200)',
  category: 'output',
  subcategory: 'LEDs & Opto',
  modelQuality: 'full',
  datasheetUrl: 'https://www.vishay.com/docs/81010/tsal6200.pdf',
  description: 'High-power 5mm 940nm IR remote transmitting LED (Vf ≈ 1.35V, solved directly in MNA!).',
  pinoutNote: 'Datasheet Ref: Vishay TSAL6200 (Anode +, Cathode -). Always use a series resistor!',
  tags: ['ir-led', 'infrared', '940nm', 'remote', 'tv', 'emitter', 'diode'],
  width: 76,
  height: 70,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: '940nm 5mm Infrared Emitter LED', partNumber: 'TSAL6200', valueLabel: '940nm • Vf 1.35V', category: 'Optoelectronics', approxCostUsd: 0.35 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.anode || !pinNetMap.cathode) return [];
    return [{ kind: 'diode', id: `irled_${instance.instanceId}`, anodeNode: pinNetMap.anode, cathodeNode: pinNetMap.cathode, forwardVoltage: 1.35, onResistance: 6, anodePinId: 'anode', cathodePinId: 'cathode' }];
  },
  checkerRules: [],
  getLiveReading: (runtime) => {
    const ma = (runtime.pinCurrents.anode ?? 0) * 1000;
    return { label: ma > 55 ? `OVERCURRENT (${ma.toFixed(0)}mA)` : ma > 1 ? `940nm IR ON (${ma.toFixed(1)}mA)` : 'IR Off', status: ma > 55 ? 'danger' : 'normal' };
  },
  renderSvg: () => <IllustratedDiscreteBody shape="disc" label="940nm" subLabel="IR TX" bodyColor="#312e81" width={76} height={70} />,
};
