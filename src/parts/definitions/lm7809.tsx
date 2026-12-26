import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN Input (11.5V–35V DC, Pin 1)', shortLabel: 'IN', type: 'power', maxV: 35, optional: false },
    { id: 'gnd', name: 'GND Common Ground (Pin 2)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vout', name: 'VOUT +9.0V Regulated (Pin 3)', shortLabel: '+9V', type: 'output', maxV: 10 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 76, startOffset: 24, pitch: 22 }
);

export const lm7809Part: PartDefinition = {
  id: 'lm7809',
  name: 'LM7809 +9V Linear Voltage Regulator',
  category: 'power',
  subcategory: 'Voltage Regulators',
  modelQuality: 'full',
  datasheetUrl: 'https://www.st.com/resource/en/datasheet/l78.pdf',
  description: 'Classic +9.0V 1.5A fixed positive linear regulator (TO-220). Requires >= 11V VIN.',
  pinoutNote: 'Datasheet Ref: L7809CV TO-220 front view (Pin 1 VIN, Pin 2 GND, Pin 3 VOUT).',
  tags: ['lm7809', '7809', '9v', 'regulator', 'linear', 'to-220'],
  width: 92,
  height: 76,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'L7809CV +9V 1.5A Regulator', partNumber: 'L7809CV', valueLabel: '+9V 1.5A TO-220', category: 'Power', approxCostUsd: 0.65 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.vin && pinNetMap.gnd) {
      out.push({ kind: 'resistor', id: `lm7809_q_${instance.instanceId}`, nodeA: pinNetMap.vin, nodeB: pinNetMap.gnd, resistance: 2200, pinAId: 'vin', pinBId: 'gnd' });
    }
    if (pinNetMap.vout && pinNetMap.gnd) {
      out.push({ kind: 'voltage_source', id: `lm7809_reg_${instance.instanceId}`, posNode: pinNetMap.vout, negNode: pinNetMap.gnd, voltage: 9.0, seriesResistance: 0.5, posPinId: 'vout', negPinId: 'gnd' });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'LM7809', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 11, maxV: 35 })],
  getLiveReading: (runtime) => ({ label: `Out ${(runtime.pinVoltages.vout ?? 0).toFixed(2)}V` }),
  renderSvg: () => <IllustratedDiscreteBody shape="to220" label="L7809" subLabel="+9.0V" width={92} height={76} />,
};
