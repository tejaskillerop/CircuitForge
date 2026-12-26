import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'm_pos', name: 'M+ Extend Positive (Red)', shortLabel: 'M+', type: 'power', maxV: 14, optional: false },
    { id: 'm_neg', name: 'M- Retract Negative (Black)', shortLabel: 'M-', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 38, pitch: 36 }
);

export const linearActuatorPart: PartDefinition = {
  id: 'linear-actuator',
  name: '12V DC Electric Linear Actuator',
  category: 'output',
  subcategory: 'Motors & Actuators',
  modelQuality: 'full',
  datasheetUrl: 'https://www.pololu.com/category/161/linear-actuators',
  description: '12V DC lead-screw push/pull linear actuator (extend on +V, retract on reverse polarity via H-bridge).',
  pinoutNote: 'Datasheet Ref: 2-wire DC brushed linear actuator (M+, M-). Requires H-bridge/relay to reverse direction.',
  tags: ['linear-actuator', 'actuator', '12v', 'motor', 'stroke', 'robotics'],
  width: 114,
  height: 88,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: '12V 100mm Electric Linear Actuator', partNumber: 'ACT-12V-100', valueLabel: '12V DC • 150N', category: 'Actuators', approxCostUsd: 29.0 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.m_pos || !pinNetMap.m_neg) return [];
    return [{ kind: 'resistor', id: `linact_${instance.instanceId}`, nodeA: pinNetMap.m_pos, nodeB: pinNetMap.m_neg, resistance: 8.5, pinAId: 'm_pos', pinBId: 'm_neg' }];
  },
  checkerRules: [],
  getLiveReading: (runtime) => {
    const v = (runtime.pinVoltages.m_pos ?? 0) - (runtime.pinVoltages.m_neg ?? 0);
    if (Math.abs(v) < 2) return { label: 'Stopped' };
    return { label: v > 0 ? `Extending (${v.toFixed(1)}V)` : `Retracting (${Math.abs(v).toFixed(1)}V)` };
  },
  renderSvg: ({ runtime, isRunning }) => {
    const v = (runtime.pinVoltages.m_pos ?? 0) - (runtime.pinVoltages.m_neg ?? 0);
    const sub = !isRunning || Math.abs(v) < 2 ? '100mm Stroke' : v > 0 ? '>>> EXTEND' : '<<< RETRACT';
    return <IllustratedModuleBody width={114} height={88} title="ACTUATOR" subtitle={sub} pcbColor="#475569" chipLabel="STROKE" chipShape="metal-probe" isRunning={isRunning} />;
  },
};
