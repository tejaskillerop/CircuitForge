import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (4.5V–24V)', shortLabel: 'VCC', type: 'power', maxV: 24, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'out', name: 'OUT (Open-Collector Low w/ Magnet)', shortLabel: 'OUT', type: 'digital', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 68, startOffset: 18, pitch: 20 }
);

export const hallA3144Part: PartDefinition<{ magnetNear: boolean }> = {
  id: 'hall-a3144',
  name: 'A3144 Hall Effect Switch',
  category: 'input',
  subcategory: 'Motion, Mag & Distance',
  modelQuality: 'full',
  datasheetUrl: 'https://www.allegromicro.com/-/media/files/datasheets/a3141-2-3-4-datasheet.pdf',
  description: 'TO-92 unipolar Hall switch pulling open-collector OUT low when a South magnetic pole approaches.',
  pinoutNote: 'Datasheet Ref: Allegro A3144EUA (VCC, GND, OUT). Open-collector output — use external pull-up resistor!',
  tags: ['a3144', 'hall effect', 'magnet', 'switch', 'rpm', 'to-92'],
  width: 76,
  height: 68,
  defaultProps: { magnetNear: true },
  propertySchema: [{ key: 'magnetNear', label: 'South Magnet Present', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Allegro A3144EUA Hall-Effect Switch (TO-92)', partNumber: 'A3144EUA', valueLabel: '4.5–24V • Open Collector', category: 'Sensors', approxCostUsd: 0.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const outEls = instance.props.magnetNear && pinNetMap.out && pinNetMap.gnd
      ? [{ kind: 'resistor' as const, id: `a3144_on_${instance.instanceId}`, nodeA: pinNetMap.out, nodeB: pinNetMap.gnd, resistance: 18, pinAId: 'out', pinBId: 'gnd' }]
      : [];
    return [
      { kind: 'resistor', id: `a3144_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1200, pinAId: 'vcc', pinBId: 'gnd' },
      ...outEls,
    ];
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'A3144 Hall Switch', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 24 })],
  getLiveReading: (_, props) => ({ label: props.magnetNear ? 'MAGNET DETECTED (LOW)' : 'Open (High-Z)' }),
  renderSvg: ({ instance }) => <IllustratedDiscreteBody width={76} height={68} shape="to92" label="A3144" subLabel={instance.props.magnetNear ? 'MAG ON' : 'OFF'} />,
};
