import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'pos', name: 'Center Ceramic Piezo + (Signal)', shortLabel: '+', type: 'analog', optional: false },
    { id: 'neg', name: 'Brass Outer Disc - (Ground)', shortLabel: '-', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 70, startOffset: 24, pitch: 28 }
);

export const piezoDiscPart: PartDefinition<{ tapImpact: number }> = {
  id: 'piezo-disc',
  name: '27mm Brass Piezo Knock/Vibration Disc',
  category: 'input',
  subcategory: 'Audio & Acoustic',
  modelQuality: 'full',
  datasheetUrl: 'https://docs.arduino.cc/built-in-examples/sensors/Knock/',
  description: '27mm brass piezoelectric tap/knock sensor element outputting voltage spikes proportional to impact.',
  pinoutNote: 'Datasheet Ref: 27mm PZT Disc (+ White Ceramic, - Outer Brass). Place 1MΩ parallel bleed resistor.',
  tags: ['piezo', 'knock', 'tap', 'vibration', 'drum', 'acoustic', 'sensor'],
  width: 78,
  height: 70,
  defaultProps: { tapImpact: 35 },
  propertySchema: [{ key: 'tapImpact', label: 'Knock Impulse (%)', type: 'number', min: 0, max: 100, step: 5 }],
  pins: PINS,
  bomSpec: () => ({ partName: '27mm Piezoelectric Brass Sensor Disc', partNumber: 'PIEZO-27MM', valueLabel: '27mm PZT Knock/Tap', category: 'Sensors', approxCostUsd: 0.6 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.pos || !pinNetMap.neg) return [];
    const imp = Math.max(0, Math.min(100, Number(instance.props.tapImpact ?? 35)));
    return [{ kind: 'voltage_source', id: `piezo_${instance.instanceId}`, posNode: pinNetMap.pos, negNode: pinNetMap.neg, voltage: Number(((imp / 100) * 4.5).toFixed(2)), seriesResistance: 4200, posPinId: 'pos', negPinId: 'neg' }];
  },
  checkerRules: [],
  getLiveReading: (runtime, props) => ({ label: `Knock ${props.tapImpact ?? 35}% (${(runtime.pinVoltages.pos ?? 0).toFixed(2)}V)` }),
  renderSvg: ({ instance }) => (
    <IllustratedDiscreteBody shape="disc" label="PIEZO" subLabel={`${instance.props.tapImpact ?? 35}%`} bodyColor="#ca8a04" width={78} height={70} />
  ),
};
