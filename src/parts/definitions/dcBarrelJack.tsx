import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'center_pos', name: 'CENTER + Tip Supply', shortLabel: '+', type: 'power', maxV: 24, optional: false },
    { id: 'sleeve_neg', name: 'SLEEVE - Barrel Ground', shortLabel: '-', type: 'ground', optional: false },
    { id: 'switch_shunt', name: 'SWITCH Detection Contact', shortLabel: 'SW', type: 'passive', optional: true },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 84, startOffset: 24, pitch: 24 }
);

export const dcBarrelJackPart: PartDefinition<{ supplyVolts: number }> = {
  id: 'dc-barrel-jack',
  name: '5.5×2.1mm DC Barrel Power Jack',
  category: 'power',
  subcategory: 'Connectors & Power Input',
  modelQuality: 'full',
  datasheetUrl: 'https://www.sparkfun.com/products/119',
  description: 'Standard center-positive 5.5×2.1mm wall-adapter DC barrel jack breakout with adjustable adapter voltage.',
  pinoutNote: 'Datasheet Ref: DC-005 3-pin breakout (CENTER+, SLEEVE-, SWITCH).',
  tags: ['barrel', 'jack', 'dc-005', '12v', '9v', 'adapter', 'power'],
  width: 100,
  height: 84,
  defaultProps: { supplyVolts: 12 },
  propertySchema: [{ key: 'supplyVolts', label: 'Adapter Voltage (V)', type: 'number', min: 3, max: 24, step: 1 }],
  pins: PINS,
  bomSpec: (p) => ({ partName: '5.5x2.1mm DC Barrel Jack Breakout', partNumber: 'BOB-10811', valueLabel: `${p.supplyVolts ?? 12}V DC Adapter`, category: 'Connectors', approxCostUsd: 1.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.center_pos || !pinNetMap.sleeve_neg) return [];
    return [{
      kind: 'voltage_source',
      id: `barrel_${instance.instanceId}`,
      posNode: pinNetMap.center_pos,
      negNode: pinNetMap.sleeve_neg,
      voltage: Math.max(1, Math.min(24, Number(instance.props.supplyVolts ?? 12))),
      seriesResistance: 0.2,
      posPinId: 'center_pos',
      negPinId: 'sleeve_neg',
    }];
  },
  checkerRules: [],
  getLiveReading: (runtime, props) => ({ label: `${props.supplyVolts ?? 12}V DC • ${Math.round(Math.abs(runtime.pinCurrents.center_pos ?? 0) * 1000)}mA` }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={100} height={84} title="DC JACK" subtitle={`${instance.props.supplyVolts ?? 12}V Center+`} pcbColor="#0f172a" chipLabel="5.5x2.1" chipShape="can" isRunning={isRunning} />
  ),
};
