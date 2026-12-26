import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND Common Ground (Pin 1)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vin', name: 'VIN Negative Input (-7V to -35V, Pin 2)', shortLabel: 'IN', type: 'power', maxV: 35, optional: false },
    { id: 'vout', name: 'VOUT -5.0V Regulated (Pin 3)', shortLabel: '-5V', type: 'output', maxV: 6 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 76, startOffset: 24, pitch: 22 }
);

export const lm7905Part: PartDefinition = {
  id: 'lm7905',
  name: 'LM7905 -5V Negative Voltage Regulator',
  category: 'power',
  subcategory: 'Voltage Regulators',
  modelQuality: 'full',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/lm79.pdf',
  description: 'Fixed -5.0V 1.5A negative linear regulator for dual-rail op-amp supplies (TO-220).',
  pinoutNote: 'Datasheet Ref: TI LM7905CT TO-220 front view (Pin 1 GND, Pin 2 VIN, Pin 3 VOUT).',
  tags: ['lm7905', '7905', '-5v', 'negative', 'regulator', 'op-amp'],
  width: 92,
  height: 76,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'LM7905CT -5V 1.5A Negative Regulator', partNumber: 'LM7905CT', valueLabel: '-5V 1.5A TO-220', category: 'Power', approxCostUsd: 0.75 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.vin && pinNetMap.gnd) {
      out.push({ kind: 'resistor', id: `lm7905_q_${instance.instanceId}`, nodeA: pinNetMap.vin, nodeB: pinNetMap.gnd, resistance: 2400, pinAId: 'vin', pinBId: 'gnd' });
    }
    if (pinNetMap.vout && pinNetMap.gnd) {
      out.push({ kind: 'voltage_source', id: `lm7905_reg_${instance.instanceId}`, posNode: pinNetMap.vout, negNode: pinNetMap.gnd, voltage: -5.0, seriesResistance: 0.5, posPinId: 'vout', negPinId: 'gnd' });
    }
    return out;
  },
  checkerRules: [],
  getLiveReading: (runtime) => ({ label: `Out ${(runtime.pinVoltages.vout ?? 0).toFixed(2)}V` }),
  renderSvg: () => <IllustratedDiscreteBody shape="to220" label="LM7905" subLabel="-5.0V" width={92} height={76} />,
};
