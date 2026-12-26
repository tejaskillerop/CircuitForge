import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN Solar Panel Input + (4.5V–28V)', shortLabel: 'PV+', type: 'power', maxV: 28, optional: false },
    { id: 'gnd', name: 'GND Common Negative', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'bat_pos', name: 'BAT+ 1S 4.2V Charge Output', shortLabel: 'BAT+', type: 'output', maxV: 4.5 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 28, pitch: 28 }
);

export const cn3791MpptPart: PartDefinition<{ mpptVolts: number }> = {
  id: 'cn3791-mppt',
  name: 'CN3791 MPPT Solar 1S Charger',
  category: 'power',
  subcategory: 'Chargers & BMS',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.consonance-elec.com/pdf/datasheet/DSE-CN3791.pdf',
  description: 'PWM MPPT 1S Li-Ion solar panel charger (4.5V–28V input → regulated 4.2V charge rail).',
  pinoutNote: 'Datasheet Ref: CN3791 Breakout (VIN Solar+, GND, BAT+ 1S).',
  tags: ['cn3791', 'mppt', 'solar', 'charger', 'li-ion', '1s'],
  width: 118,
  height: 88,
  defaultProps: { mpptVolts: 9 },
  propertySchema: [{ key: 'mpptVolts', label: 'Panel Vmp Rating (V)', type: 'number', min: 6, max: 18, step: 3 }],
  pins: PINS,
  bomSpec: (p) => ({ partName: 'CN3791 MPPT Solar Charger Module', partNumber: 'MOD-CN3791', valueLabel: `${p.mpptVolts ?? 9}V Solar → 4.2V`, category: 'Power', approxCostUsd: 3.1 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.vin && pinNetMap.gnd) {
      out.push({ kind: 'resistor', id: `cn3791_q_${instance.instanceId}`, nodeA: pinNetMap.vin, nodeB: pinNetMap.gnd, resistance: 1800, pinAId: 'vin', pinBId: 'gnd' });
    }
    if (pinNetMap.bat_pos && pinNetMap.gnd) {
      out.push({ kind: 'voltage_source', id: `cn3791_out_${instance.instanceId}`, posNode: pinNetMap.bat_pos, negNode: pinNetMap.gnd, voltage: 4.2, seriesResistance: 0.12, posPinId: 'bat_pos', negPinId: 'gnd' });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'CN3791 MPPT', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 4.5, maxV: 28 })],
  getLiveReading: (runtime) => ({ label: `PV ${(runtime.pinVoltages.vin ?? 0).toFixed(1)}V → BAT ${(runtime.pinVoltages.bat_pos ?? 0).toFixed(2)}V` }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={118} height={88} title="CN3791" subtitle={`MPPT ${instance.props.mpptVolts ?? 9}V`} pcbColor="#1e40af" chipLabel="220" chipShape="inductor" isRunning={isRunning} />
  ),
};
