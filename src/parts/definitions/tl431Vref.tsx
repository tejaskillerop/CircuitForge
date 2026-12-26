import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'ref', name: 'Pin 1: REF Voltage Sense (2.495V)', shortLabel: 'REF', type: 'analog', optional: false },
    { id: 'anode', name: 'Pin 2: Anode (GND Return)', shortLabel: 'A', type: 'ground', optional: false },
    { id: 'cathode', name: 'Pin 3: Cathode (Shunt Output K)', shortLabel: 'K', type: 'passive', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 70, startOffset: 20, pitch: 20 }
);

export const tl431VrefPart: PartDefinition<{ targetVolts: number }> = {
  id: 'tl431-vref',
  name: 'TL431 Adjustable Shunt Reference (TO-92)',
  category: 'ic',
  subcategory: 'Timers & Op-Amps',
  modelQuality: 'full',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/tl431.pdf',
  description: 'TI TL431 2.495V–36V programmable precision Zener shunt regulator (REF-A-K in TO-92).',
  pinoutNote: 'Datasheet Ref: TI TL431CLP TO-92 flat view (Pin 1 REF, Pin 2 Anode, Pin 3 Cathode).',
  tags: ['tl431', 'vref', 'shunt-regulator', 'zener', '2.5v', 'precision', 'ti'],
  width: 80,
  height: 70,
  defaultProps: { targetVolts: 2.5 },
  propertySchema: [{ key: 'targetVolts', label: 'Clamped Reference (2.5V–36V)', type: 'number', min: 2.5, max: 36, step: 0.25 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'TI TL431 Precision Shunt Reference', partNumber: 'TL431CLP', valueLabel: '2.495–36V TO-92', category: 'Semiconductors', approxCostUsd: 0.25 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.cathode && pinNetMap.anode) {
      const clamp = Math.max(2.495, Math.min(36, Number(instance.props.targetVolts ?? 2.5)));
      out.push({ kind: 'diode', id: `tl431_k_${instance.instanceId}`, anodeNode: pinNetMap.cathode, cathodeNode: pinNetMap.anode, forwardVoltage: clamp, onResistance: 0.25, anodePinId: 'cathode', cathodePinId: 'anode' });
    }
    return out;
  },
  checkerRules: [],
  getLiveReading: (runtime) => ({ label: `Vk ${((runtime.pinVoltages.cathode ?? 0) - (runtime.pinVoltages.anode ?? 0)).toFixed(2)}V` }),
  renderSvg: ({ instance }) => <IllustratedDiscreteBody shape="to92" label="TL431" subLabel={`${instance.props.targetVolts ?? 2.5}V`} width={80} height={70} />,
};
