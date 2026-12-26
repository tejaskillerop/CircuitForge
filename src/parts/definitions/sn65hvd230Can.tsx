import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = [
  ...buildSingleRowPins(
    [
      { id: 'v3_3', name: '3V3 Supply (3.0V–3.6V MAX!)', shortLabel: '3V3', type: 'power', maxV: 3.6, optional: false },
      { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
      { id: 'ctx', name: 'CTX CAN TX Data In (3.3V)', shortLabel: 'CTX', type: 'digital', maxV: 3.6 },
      { id: 'crx', name: 'CRX CAN RX Data Out (3.3V)', shortLabel: 'CRX', type: 'output', maxV: 3.6 },
    ] as SimplePinSpec[],
    { side: 'bottom', fixedCoord: 92, startOffset: 20, pitch: 22 }
  ),
  ...buildSingleRowPins(
    [
      { id: 'canh', name: 'CANH Differential High', shortLabel: 'CNH', type: 'passive' },
      { id: 'canl', name: 'CANL Differential Low', shortLabel: 'CNL', type: 'passive' },
    ] as SimplePinSpec[],
    { side: 'top', fixedCoord: 0, startOffset: 42, pitch: 28 }
  ),
];

export const sn65hvd230CanPart: PartDefinition = {
  id: 'sn65hvd230-can',
  name: 'SN65HVD230 3.3V CAN Transceiver',
  category: 'ic',
  subcategory: 'Ethernet & CAN',
  modelQuality: 'full',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/sn65hvd230.pdf',
  description: 'TI 3.3V differential CAN bus transceiver for ESP32 TWAI / STM32 bxCAN with 120Ω termination in MNA.',
  pinoutNote: 'Datasheet Ref: SN65HVD230 Breakout (3V3, GND, CTX, CRX bottom; CANH, CANL top).',
  tags: ['sn65hvd230', 'can', 'canbus', 'esp32', 'stm32', 'automotive', 'ti'],
  width: 118,
  height: 92,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'TI SN65HVD230 3.3V CAN Bus Breakout', partNumber: 'MOD-SN65HVD230', valueLabel: '3.3V CAN + 120Ω Term', category: 'Interface', approxCostUsd: 3.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [
      { kind: 'resistor', id: `can230_q_${instance.instanceId}`, nodeA: pinNetMap.v3_3, nodeB: pinNetMap.gnd, resistance: 900, pinAId: 'v3_3', pinBId: 'gnd' },
    ];
    if (pinNetMap.canh && pinNetMap.canl) {
      out.push({ kind: 'resistor', id: `can230_t_${instance.instanceId}`, nodeA: pinNetMap.canh, nodeB: pinNetMap.canl, resistance: 120, pinAId: 'canh', pinBId: 'canl' });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'SN65HVD230', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'v3_3', minV: 3.0, maxV: 3.6 })],
  getLiveReading: (runtime) => ({ label: `Diff ${((runtime.pinVoltages.canh ?? 0) - (runtime.pinVoltages.canl ?? 0)).toFixed(2)}V` }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={118} height={92} title="HVD230" subtitle="3.3V CAN Bus" pcbColor="#1d4ed8" chipLabel="VP230" hasScrewTerminal isRunning={isRunning} />
  ),
};
