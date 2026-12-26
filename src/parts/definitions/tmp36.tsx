import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vs', name: '+Vs Supply (2.7V–5.5V)', shortLabel: '+Vs', type: 'power', maxV: 5.5, optional: false },
    { id: 'vout', name: 'VOUT (0.50V + 10mV/°C)', shortLabel: 'OUT', type: 'analog', optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 68, startOffset: 18, pitch: 20 }
);

export const tmp36Part: PartDefinition<{ tempC: number }> = {
  id: 'tmp36',
  name: 'TMP36 Analog Temp Sensor',
  category: 'input',
  subcategory: 'Temp & Weather',
  modelQuality: 'full',
  datasheetUrl: 'https://www.analog.com/media/en/technical-documentation/data-sheets/TMP35_36_37.pdf',
  description: 'TO-92 analog centigrade sensor (`VOUT = 0.5V + 10mV/°C`, reads `-40°C..+125°C` without negative rail).',
  pinoutNote: 'Datasheet Ref: Analog Devices TMP36 TO-92 (flat face: Vs, VOUT, GND). Full linear voltage equation solved in MNA!',
  tags: ['tmp36', 'temperature', 'analog', 'to-92', 'sensor'],
  width: 76,
  height: 68,
  defaultProps: { tempC: 25 },
  propertySchema: [{ key: 'tempC', label: 'Ambient Temperature (°C)', type: 'number', min: -40, max: 125 }],
  pins: PINS,
  bomSpec: (props) => ({ partName: 'Analog Devices TMP36GT9Z Temp Sensor', partNumber: 'TMP36GT9Z', valueLabel: `${props.tempC ?? 25}°C • 10mV/°C`, category: 'Sensors', approxCostUsd: 1.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const t = Math.max(-40, Math.min(125, Number(instance.props.tempC ?? 25)));
    const vout = Math.max(0.1, Number((0.5 + t * 0.01).toFixed(3)));
    return [
      { kind: 'resistor', id: `tmp36_q_${instance.instanceId}`, nodeA: pinNetMap.vs, nodeB: pinNetMap.gnd, resistance: 50_000, pinAId: 'vs', pinBId: 'gnd' },
      { kind: 'voltage_source', id: `tmp36_v_${instance.instanceId}`, posNode: pinNetMap.vout, negNode: pinNetMap.gnd, voltage: vout, seriesResistance: 50, posPinId: 'vout' },
    ];
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'TMP36', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vs', minV: 2.7, maxV: 5.5 })],
  getLiveReading: (runtime, props) => {
    const vout = runtime.pinVoltages.vout ?? 0;
    return { label: `${props.tempC}°C (${vout.toFixed(2)}V)` };
  },
  renderSvg: ({ instance }) => <IllustratedDiscreteBody width={76} height={68} shape="to92" label="TMP36" subLabel={`${instance.props.tempC}°C`} />,
};
