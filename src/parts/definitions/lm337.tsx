import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'adj', name: 'ADJ Adjust Feedback (Pin 1)', shortLabel: 'ADJ', type: 'analog' },
    { id: 'vin', name: 'VIN Negative Input (-3V to -40V, Pin 2)', shortLabel: 'VIN', type: 'power', maxV: 40, optional: false },
    { id: 'vout', name: 'VOUT Regulated Negative Output (Pin 3)', shortLabel: 'OUT', type: 'output', maxV: 37 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 76, startOffset: 24, pitch: 22 }
);

export const lm337Part: PartDefinition<{ targetVolts: number }> = {
  id: 'lm337',
  name: 'LM337 Adjustable Negative Regulator',
  category: 'power',
  subcategory: 'Voltage Regulators',
  modelQuality: 'full',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/lm337.pdf',
  description: 'TI 1.5A negative adjustable linear regulator (-1.25V to -37V) in TO-220 package.',
  pinoutNote: 'Datasheet Ref: TI LM337T TO-220 front view (Pin 1 ADJ, Pin 2 VIN, Pin 3 VOUT).',
  tags: ['lm337', 'regulator', 'negative', 'linear', 'to-220', 'ti'],
  width: 92,
  height: 76,
  defaultProps: { targetVolts: -5 },
  propertySchema: [{ key: 'targetVolts', label: 'Set Output Voltage (V)', type: 'number', min: -30, max: -1.25, step: 0.25 }],
  pins: PINS,
  bomSpec: (p) => ({ partName: 'LM337T Negative Linear Regulator', partNumber: 'LM337T/NOPB', valueLabel: `${p.targetVolts ?? -5}V 1.5A TO-220`, category: 'Power', approxCostUsd: 0.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.vin && pinNetMap.adj) {
      out.push({ kind: 'resistor', id: `lm337_q_${instance.instanceId}`, nodeA: pinNetMap.vin, nodeB: pinNetMap.adj, resistance: 2400, pinAId: 'vin', pinBId: 'adj' });
    }
    if (pinNetMap.vout && pinNetMap.adj) {
      const target = Math.max(-30, Math.min(-1.25, Number(instance.props.targetVolts ?? -5)));
      out.push({ kind: 'voltage_source', id: `lm337_reg_${instance.instanceId}`, posNode: pinNetMap.vout, negNode: pinNetMap.adj, voltage: target, seriesResistance: 0.8, posPinId: 'vout', negPinId: 'adj' });
    }
    return out;
  },
  checkerRules: [],
  getLiveReading: (runtime, props) => ({ label: `Out ${(runtime.pinVoltages.vout ?? props.targetVolts ?? -5).toFixed(2)}V` }),
  renderSvg: ({ instance }) => (
    <IllustratedDiscreteBody shape="to220" label="LM337" subLabel={`${instance.props.targetVolts ?? -5}V`} width={92} height={76} />
  ),
};
