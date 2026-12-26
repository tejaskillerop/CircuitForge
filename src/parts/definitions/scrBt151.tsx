import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'cathode', name: 'Cathode (K, Pin 1)', shortLabel: 'K', type: 'passive', optional: false },
    { id: 'anode', name: 'Anode (A, Pin 2 / Tab)', shortLabel: 'A', type: 'passive', optional: false },
    { id: 'gate', name: 'Gate (G, Pin 3)', shortLabel: 'G', type: 'digital', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 76, startOffset: 24, pitch: 22 }
);

export const scrBt151Part: PartDefinition<{ latched: boolean }> = {
  id: 'scr-bt151',
  name: 'BT151 SCR Thyristor (Silicon Controlled Rectifier)',
  category: 'ic',
  subcategory: 'Transistors & FETs',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ween-semi.com/sites/default/files/documents/bt151-500r.pdf',
  description: 'WeEn BT151-500R 12A 500V latched SCR thyristor in TO-220AB (Cathode-Anode-Gate). Simplified DC latch.',
  pinoutNote: 'Datasheet Ref: BT151 TO-220AB (Pin 1 Cathode, Pin 2 Anode, Pin 3 Gate).',
  tags: ['scr', 'bt151', 'thyristor', 'crowbar', 'latch', 'to-220'],
  width: 92,
  height: 76,
  defaultProps: { latched: true },
  propertySchema: [{ key: 'latched', label: 'SCR Triggered / Latched', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({ partName: 'BT151-500R 12A SCR Thyristor', partNumber: 'BT151-500R', valueLabel: '12A SCR TO-220', category: 'Semiconductors', approxCostUsd: 0.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.anode && pinNetMap.cathode && instance.props.latched) {
      out.push({ kind: 'diode', id: `bt151_ak_${instance.instanceId}`, anodeNode: pinNetMap.anode, cathodeNode: pinNetMap.cathode, forwardVoltage: 1.1, onResistance: 0.15, anodePinId: 'anode', cathodePinId: 'cathode' });
    }
    if (pinNetMap.gate && pinNetMap.cathode) {
      out.push({ kind: 'diode', id: `bt151_gk_${instance.instanceId}`, anodeNode: pinNetMap.gate, cathodeNode: pinNetMap.cathode, forwardVoltage: 0.8, onResistance: 25, anodePinId: 'gate', cathodePinId: 'cathode' });
    }
    return out;
  },
  checkerRules: [],
  getLiveReading: (runtime, props) => ({ label: `${props.latched ? 'LATCHED' : 'BLOCKING'} • Ia ${(Math.abs(runtime.pinCurrents.anode ?? 0) * 1000).toFixed(0)}mA` }),
  renderSvg: () => <IllustratedDiscreteBody shape="to220" label="BT151" subLabel="SCR KAG" width={92} height={76} />,
};
