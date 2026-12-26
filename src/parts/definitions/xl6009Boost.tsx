import { MnaElement, PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildDualRowPins(
  [
    { id: 'in_pos', name: 'IN+ DC Input (3.0V–32V)', shortLabel: 'IN+', type: 'power', maxV: 32, optional: false },
    { id: 'in_neg', name: 'IN- Input Ground', shortLabel: 'IN-', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'out_pos', name: 'OUT+ Step-Up Output (5V–35V)', shortLabel: 'OUT+', type: 'output', maxV: 35 },
    { id: 'out_neg', name: 'OUT- Output Ground', shortLabel: 'OUT-', type: 'ground' },
  ] as SimplePinSpec[],
  132,
  30,
  28
);

export const xl6009BoostPart: PartDefinition<{ targetVolts: number }> = {
  id: 'xl6009-boost',
  name: 'XL6009 4A Step-Up Boost Converter',
  category: 'power',
  subcategory: 'DC-DC Converters',
  modelQuality: 'full',
  datasheetUrl: 'https://www.haoyuelectronics.com/Attachment/XL6009/XL6009-DC-DC-Converter-Datasheet.pdf',
  description: '4A 400kHz DC-DC boost converter module stepping 3V–32V up to 5V–35V.',
  pinoutNote: 'Datasheet Ref: XL6009 4-pad module (IN+, IN- left; OUT+, OUT- right). Output always >= Input.',
  tags: ['xl6009', 'boost', 'step-up', '4a', 'dc-dc', '12v', '24v'],
  width: 132,
  height: 90,
  defaultProps: { targetVolts: 12.0 },
  propertySchema: [{ key: 'targetVolts', label: 'Boost Target (V)', type: 'number', min: 5, max: 35, step: 0.5 }],
  pins: PINS,
  bomSpec: (p) => ({ partName: 'XL6009E1 4A Boost Converter Module', partNumber: 'MOD-XL6009', valueLabel: `Boost → ${p.targetVolts ?? 12}V 4A`, category: 'Power', approxCostUsd: 1.85 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.in_neg && pinNetMap.out_neg) {
      out.push({ kind: 'resistor', id: `xl6009_g_${instance.instanceId}`, nodeA: pinNetMap.in_neg, nodeB: pinNetMap.out_neg, resistance: 0.02, pinAId: 'in_neg', pinBId: 'out_neg' });
    }
    if (pinNetMap.in_pos && pinNetMap.in_neg) {
      out.push({ kind: 'resistor', id: `xl6009_q_${instance.instanceId}`, nodeA: pinNetMap.in_pos, nodeB: pinNetMap.in_neg, resistance: 1800, pinAId: 'in_pos', pinBId: 'in_neg' });
    }
    if (pinNetMap.out_pos && pinNetMap.out_neg) {
      const target = Math.max(5, Math.min(35, Number(instance.props.targetVolts ?? 12)));
      out.push({ kind: 'voltage_source', id: `xl6009_out_${instance.instanceId}`, posNode: pinNetMap.out_pos, negNode: pinNetMap.out_neg, voltage: target, seriesResistance: 0.12, posPinId: 'out_pos', negPinId: 'out_neg' });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'XL6009 Boost', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'in_pos', gndPin: 'in_neg', minV: 3.0, maxV: 32 })],
  getLiveReading: (runtime, props) => ({ label: `Out ${(runtime.pinVoltages.out_pos ?? props.targetVolts ?? 12).toFixed(2)}V` }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={132} height={90} title="XL6009" subtitle={`Boost ${instance.props.targetVolts ?? 12}V`} pcbColor="#1d4ed8" chipLabel="470" chipShape="inductor" isRunning={isRunning} />
  ),
};
