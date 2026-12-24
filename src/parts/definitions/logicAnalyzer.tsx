import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const PINS = buildSingleRowPins(
  [
    { id: 'ch0', name: 'CH0 Digital Probe', shortLabel: 'CH0', type: 'digital' },
    { id: 'ch1', name: 'CH1 Digital Probe', shortLabel: 'CH1', type: 'digital' },
    { id: 'ch2', name: 'CH2 Digital Probe', shortLabel: 'CH2', type: 'digital' },
    { id: 'ch3', name: 'CH3 Digital Probe', shortLabel: 'CH3', type: 'digital' },
    { id: 'gnd', name: 'GND Reference', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'left', fixedCoord: 0, startOffset: 20, pitch: 15 }
);

export const logicAnalyzerPart: PartDefinition = {
  id: 'logic-analyzer',
  name: '4-Ch Logic Analyzer Probe',
  category: 'input',
  description: '4-channel digital logic probe pod (CH0–CH3 HIGH/LOW readout vs GND).',
  pinoutNote: '4-channel USB logic analyzer pod: CH0, CH1, CH2, CH3, GND.',
  tags: ['logic analyzer', 'probe', 'digital', 'spi', 'i2c', 'uart', 'lab'],
  width: 124,
  height: 96,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: '4-Channel USB Logic Analyzer (Virtual)',
    partNumber: 'LAB-LA-4CH',
    valueLabel: '4-Ch Logic Probe',
    category: 'Lab Tools',
    approxCostUsd: 0,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    ['ch0', 'ch1', 'ch2', 'ch3'].map((ch) => ({
      kind: 'resistor' as const,
      id: `la_${ch}_${instance.instanceId}`,
      nodeA: pinNetMap[ch],
      nodeB: pinNetMap.gnd,
      resistance: 1_000_000,
      pinAId: ch,
      pinBId: 'gnd',
    })),
  getLiveReading: (runtime) => {
    const bits = ['ch0', 'ch1', 'ch2', 'ch3'].map((c) => ((runtime.pinVoltages[c] ?? 0) > 1.8 ? '1' : '0')).join('');
    return { label: `Logic [${bits}]`, status: 'normal' };
  },
  renderSvg: ({ runtime, isRunning }) => {
    const bits = ['ch0', 'ch1', 'ch2', 'ch3'].map((c) => ((runtime.pinVoltages[c] ?? 0) > 1.8 ? '1' : '0')).join(' ');
    return <GrittyBoardBody width={124} height={96} title="LOGIC" subtitle={isRunning ? bits : 'CH0-CH3'} accent="#4ade80" bodyFill="#18181b" hasUsb isRunning={isRunning} />;
  },
};
