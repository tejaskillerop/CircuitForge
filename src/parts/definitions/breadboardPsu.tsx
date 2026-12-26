import { MnaElement, PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildDualRowPins(
  [
    { id: 'l_vcc', name: 'Left Rail + (3.3V / 5.0V)', shortLabel: 'L+', type: 'power', maxV: 5.5, optional: false },
    { id: 'l_gnd', name: 'Left Rail - (GND)', shortLabel: 'L-', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'r_vcc', name: 'Right Rail + (3.3V / 5.0V)', shortLabel: 'R+', type: 'power', maxV: 5.5, optional: false },
    { id: 'r_gnd', name: 'Right Rail - (GND)', shortLabel: 'R-', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  134,
  28,
  26
);

export const breadboardPsuPart: PartDefinition<{ leftVolts: number; rightVolts: number }> = {
  id: 'breadboard-psu',
  name: 'MB102 Breadboard Dual-Rail Power Supply',
  category: 'power',
  subcategory: 'Lab & Prototyping',
  modelQuality: 'full',
  datasheetUrl: 'https://shillehtek.com/blogs/news/mb102-breadboard-power-supply-module-guide',
  description: 'Classic YwRobot MB102 snap-on dual 3.3V / 5.0V breadboard regulator module (700mA max total).',
  pinoutNote: 'Datasheet Ref: MB102 Dual-Rail Output (L+/L- left; R+/R- right). Set jumpers independently to 3.3V or 5V!',
  tags: ['mb102', 'breadboard-psu', 'power-supply', '3.3v', '5v', 'dual-rail', 'lab'],
  width: 134,
  height: 86,
  defaultProps: { leftVolts: 5, rightVolts: 3.3 },
  propertySchema: [
    { key: 'leftVolts', label: 'Left Rail Jumper', type: 'select', options: [{ label: '5.0V', value: 5 }, { label: '3.3V', value: 3.3 }] },
    { key: 'rightVolts', label: 'Right Rail Jumper', type: 'select', options: [{ label: '3.3V', value: 3.3 }, { label: '5.0V', value: 5 }] },
  ],
  pins: PINS,
  bomSpec: () => ({ partName: 'MB102 Breadboard 3.3V/5V Power Module', partNumber: 'MOD-MB102', valueLabel: 'Dual 3.3V/5V 700mA', category: 'Power', approxCostUsd: 1.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.l_gnd && pinNetMap.r_gnd) out.push({ kind: 'resistor', id: `mb102_g_${instance.instanceId}`, nodeA: pinNetMap.l_gnd, nodeB: pinNetMap.r_gnd, resistance: 0.02, pinAId: 'l_gnd', pinBId: 'r_gnd' });
    if (pinNetMap.l_vcc && pinNetMap.l_gnd) out.push({ kind: 'voltage_source', id: `mb102_l_${instance.instanceId}`, posNode: pinNetMap.l_vcc, negNode: pinNetMap.l_gnd, voltage: Number(instance.props.leftVolts ?? 5), seriesResistance: 0.25, posPinId: 'l_vcc', negPinId: 'l_gnd' });
    if (pinNetMap.r_vcc && pinNetMap.r_gnd) out.push({ kind: 'voltage_source', id: `mb102_r_${instance.instanceId}`, posNode: pinNetMap.r_vcc, negNode: pinNetMap.r_gnd, voltage: Number(instance.props.rightVolts ?? 3.3), seriesResistance: 0.25, posPinId: 'r_vcc', negPinId: 'r_gnd' });
    return out;
  },
  checkerRules: [],
  getLiveReading: (_r, props) => ({ label: `L:${props.leftVolts ?? 5}V • R:${props.rightVolts ?? 3.3}V` }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={134} height={86} title="MB102 PSU" subtitle={`L:${instance.props.leftVolts ?? 5}V / R:${instance.props.rightVolts ?? 3.3}V`} pcbColor="#0f172a" chipLabel="1117×2" ledColor="#22c55e" hasUsbC isRunning={isRunning} />
  ),
};
