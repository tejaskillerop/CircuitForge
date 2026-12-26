import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = [
  ...buildSingleRowPins(
    [
      { id: 'gnd', name: 'GND Control Ground', shortLabel: 'GND', type: 'ground', optional: false },
      { id: 'in1', name: 'IN1 Relay 1 Trigger (Active-LOW)', shortLabel: 'IN1', type: 'digital' },
      { id: 'in2', name: 'IN2 Relay 2 Trigger (Active-LOW)', shortLabel: 'IN2', type: 'digital' },
      { id: 'vcc', name: 'VCC 5V Opto/Coil Rail', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    ] as SimplePinSpec[],
    { side: 'bottom', fixedCoord: 96, startOffset: 24, pitch: 24 }
  ),
  ...buildSingleRowPins(
    [
      { id: 'com1', name: 'COM1 Relay 1 Common', shortLabel: 'C1', type: 'passive' },
      { id: 'no1', name: 'NO1 Relay 1 Normally Open', shortLabel: 'NO1', type: 'passive' },
      { id: 'nc1', name: 'NC1 Relay 1 Normally Closed', shortLabel: 'NC1', type: 'passive' },
      { id: 'com2', name: 'COM2 Relay 2 Common', shortLabel: 'C2', type: 'passive' },
      { id: 'no2', name: 'NO2 Relay 2 Normally Open', shortLabel: 'NO2', type: 'passive' },
      { id: 'nc2', name: 'NC2 Relay 2 Normally Closed', shortLabel: 'NC2', type: 'passive' },
    ] as SimplePinSpec[],
    { side: 'top', fixedCoord: 0, startOffset: 16, pitch: 20 }
  ),
];

export const relay2chPart: PartDefinition<{ k1Energized: boolean; k2Energized: boolean }> = {
  id: 'relay-2ch',
  name: '2-Channel 5V Opto-Relay Module',
  category: 'output',
  subcategory: 'Relays & Dimming',
  modelQuality: 'full',
  datasheetUrl: 'https://lastminuteengineers.com/two-channel-relay-module-arduino-tutorial/',
  description: 'Dual SRD-05VDC-SL-C SPDT relay breakout with PC817 optocouplers & COM/NO/NC contacts solved in MNA.',
  pinoutNote: 'Datasheet Ref: 2-Ch Relay Board (GND, IN1, IN2, VCC bottom; COM1/NO1/NC1 + COM2/NO2/NC2 top). Active-LOW.',
  tags: ['relay', '2ch', 'dual', 'opto', '5v', 'spdt', 'switch'],
  width: 142,
  height: 96,
  defaultProps: { k1Energized: true, k2Energized: false },
  propertySchema: [
    { key: 'k1Energized', label: 'Relay 1 Coil Active (Test Switch)', type: 'boolean' },
    { key: 'k2Energized', label: 'Relay 2 Coil Active (Test Switch)', type: 'boolean' },
  ],
  pins: PINS,
  bomSpec: () => ({ partName: '2-Channel 5V Opto-Isolated Relay Module', partNumber: 'MOD-RLY-2CH', valueLabel: '2× SPDT 5V Coil', category: 'Actuators', approxCostUsd: 2.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [
      { kind: 'resistor', id: `rly2_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 140, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    for (const [idx, active] of [[1, Boolean(instance.props.k1Energized)], [2, Boolean(instance.props.k2Energized)]] as const) {
      const com = pinNetMap[`com${idx}`];
      const no = pinNetMap[`no${idx}`];
      const nc = pinNetMap[`nc${idx}`];
      if (com && no) out.push({ kind: 'resistor', id: `rly2_no${idx}_${instance.instanceId}`, nodeA: com, nodeB: no, resistance: active ? 0.05 : 1e8, pinAId: `com${idx}`, pinBId: `no${idx}` });
      if (com && nc) out.push({ kind: 'resistor', id: `rly2_nc${idx}_${instance.instanceId}`, nodeA: com, nodeB: nc, resistance: active ? 1e8 : 0.05, pinAId: `com${idx}`, pinBId: `nc${idx}` });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: '2-Ch Relay', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 5.5 })],
  getLiveReading: (_r, props) => ({ label: `K1 ${props.k1Energized ? 'ON' : 'OFF'} • K2 ${props.k2Energized ? 'ON' : 'OFF'}` }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={142} height={96} title="2CH RELAY" subtitle={`K1:${instance.props.k1Energized ? 'NO' : 'NC'} K2:${instance.props.k2Energized ? 'NO' : 'NC'}`} pcbColor="#1d4ed8" chipLabel="SRD-05V" hasScrewTerminal isRunning={isRunning} />
  ),
};
