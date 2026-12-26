import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (2.7V–6.5V)', shortLabel: 'VCC', type: 'power', maxV: 6.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'out', name: 'OUT (Linear VCC/2 ±1.2V)', shortLabel: 'OUT', type: 'analog', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 68, startOffset: 18, pitch: 20 }
);

export const hallSs49ePart: PartDefinition<{ fluxGauss: number }> = {
  id: 'hall-ss49e',
  name: 'SS49E Linear Hall Sensor',
  category: 'input',
  subcategory: 'Motion, Mag & Distance',
  modelQuality: 'full',
  datasheetUrl: 'https://sps.honeywell.com/us/en/products/advanced-sensing-technologies/industrial-sensing/industrial-sensors/magnetic-sensors/linear-and-angle-sensor-ics/ss49e',
  description: 'Ratiometric linear Hall-effect magnetic field sensor (`VCC/2` at 0G, swings `~1.0–4.0V` over ±1000G).',
  pinoutNote: 'Datasheet Ref: Honeywell SS49E TO-92 (VCC, GND, OUT). Linear ratiometric voltage solved in MNA!',
  tags: ['ss49e', 'hall effect', 'linear', 'gauss', 'magnet', 'to-92'],
  width: 76,
  height: 68,
  defaultProps: { fluxGauss: 250 },
  propertySchema: [{ key: 'fluxGauss', label: 'Magnetic Flux (Gauss)', type: 'number', min: -1000, max: 1000 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Honeywell SS49E Linear Hall Sensor (TO-92)', partNumber: 'SS49E', valueLabel: '±1000G • Analog', category: 'Sensors', approxCostUsd: 0.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const g = Math.max(-1000, Math.min(1000, Number(instance.props.fluxGauss ?? 250)));
    const vout = Number((2.5 + (g / 1000) * 1.4).toFixed(3));
    return [
      { kind: 'resistor', id: `ss49_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1000, pinAId: 'vcc', pinBId: 'gnd' },
      { kind: 'voltage_source', id: `ss49_o_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: vout, seriesResistance: 40, posPinId: 'out' },
    ];
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'SS49E Hall', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.7, maxV: 6.5 })],
  getLiveReading: (runtime, props) => ({ label: `${props.fluxGauss}G (${(runtime.pinVoltages.out ?? 0).toFixed(2)}V)` }),
  renderSvg: ({ instance }) => <IllustratedDiscreteBody width={76} height={68} shape="to92" label="SS49E" subLabel={`${instance.props.fluxGauss}G`} />,
};
