import { MnaElement, PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildDualRowPins(
  [
    { id: 'in_pos', name: 'IN+ DC Input (4.5V–28V)', shortLabel: 'IN+', type: 'power', maxV: 28, optional: false },
    { id: 'in_neg', name: 'IN- Input Ground', shortLabel: 'IN-', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'out_pos', name: 'OUT+ Regulated Step-Down Output', shortLabel: 'OUT+', type: 'output', maxV: 20 },
    { id: 'out_neg', name: 'OUT- Output Ground', shortLabel: 'OUT-', type: 'ground' },
  ] as SimplePinSpec[],
  124,
  30,
  28
);

export const mp1584BuckPart: PartDefinition<{ targetVolts: number }> = {
  id: 'mp1584-buck',
  name: 'MP1584EN 3A Mini Buck Converter',
  category: 'power',
  subcategory: 'DC-DC Converters',
  modelQuality: 'full',
  datasheetUrl: 'https://www.monolithicpower.com/en/documentview/productdocument/index/version/2/document_type/Datasheet/lang/en/sku/MP1584/',
  description: 'Ultra-compact 3A 1.5MHz step-down buck converter (4.5V–28V IN → 0.8V–20V OUT).',
  pinoutNote: 'Datasheet Ref: MP1584EN 4-pad layout (IN+, IN- left; OUT+, OUT- right).',
  tags: ['mp1584', 'buck', 'step-down', '3a', 'dc-dc', '5v', '3.3v'],
  width: 124,
  height: 88,
  defaultProps: { targetVolts: 5.0 },
  propertySchema: [{ key: 'targetVolts', label: 'Adjusted Output (V)', type: 'number', min: 1.2, max: 20, step: 0.1 }],
  pins: PINS,
  bomSpec: (p) => ({ partName: 'MP1584EN 3A Mini Buck Converter', partNumber: 'MOD-MP1584', valueLabel: `4.5–28V → ${p.targetVolts ?? 5}V`, category: 'Power', approxCostUsd: 1.4 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.in_neg && pinNetMap.out_neg) {
      out.push({ kind: 'resistor', id: `mp1584_g_${instance.instanceId}`, nodeA: pinNetMap.in_neg, nodeB: pinNetMap.out_neg, resistance: 0.02, pinAId: 'in_neg', pinBId: 'out_neg' });
    }
    if (pinNetMap.in_pos && pinNetMap.in_neg) {
      out.push({ kind: 'resistor', id: `mp1584_q_${instance.instanceId}`, nodeA: pinNetMap.in_pos, nodeB: pinNetMap.in_neg, resistance: 2800, pinAId: 'in_pos', pinBId: 'in_neg' });
    }
    if (pinNetMap.out_pos && pinNetMap.out_neg) {
      const target = Math.max(0.8, Math.min(20, Number(instance.props.targetVolts ?? 5)));
      out.push({ kind: 'voltage_source', id: `mp1584_out_${instance.instanceId}`, posNode: pinNetMap.out_pos, negNode: pinNetMap.out_neg, voltage: target, seriesResistance: 0.08, posPinId: 'out_pos', negPinId: 'out_neg' });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MP1584 Buck', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'in_pos', gndPin: 'in_neg', minV: 4.5, maxV: 28 })],
  getLiveReading: (runtime, props) => ({ label: `Out ${(runtime.pinVoltages.out_pos ?? props.targetVolts ?? 5).toFixed(2)}V` }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={124} height={88} title="MP1584" subtitle={`Buck ${instance.props.targetVolts ?? 5}V`} pcbColor="#15803d" chipLabel="4R7" chipShape="inductor" isRunning={isRunning} />
  ),
};
