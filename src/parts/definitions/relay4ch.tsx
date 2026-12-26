import { MnaElement, PartDefinition } from '../types';

/**
 * Datasheet Reference: 4-Channel 5V Optocoupled Relay Module (Songle SRD-05VDC-SL-C × 4)
 * Left header: GND, IN1..IN4 (Active LOW), VCC | Right screw terminals: CH1..CH4 COM & NO
 */
export const relay4chPart: PartDefinition = {
  id: 'relay-4ch',
  name: '4-Channel Relay Board',
  category: 'ic',
  description: '4-channel 5V SPDT opto-isolated relay module (Active-LOW IN1..IN4) with 10A screw terminals.',
  pinoutNote:
    'Datasheet Ref: 4-Ch 5V Optocoupler Relay Board (GND, IN1–IN4, VCC on left; COM1/NO1..COM4/NO4 terminals on right). Pull INx LOW (< 2V) while VCC=5V to close each relay.',
  tags: ['relay', '4-channel', 'relay board', 'optocoupler', 'spdt', 'switching'],
  width: 170,
  height: 196,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'gnd', name: 'GND (Ground)', shortLabel: 'GND', x: 0, y: 34, side: 'left', electricalType: 'ground' },
    { id: 'in1', name: 'IN1 (Active LOW Ch1)', shortLabel: 'IN1', x: 0, y: 58, side: 'left', electricalType: 'digital' },
    { id: 'in2', name: 'IN2 (Active LOW Ch2)', shortLabel: 'IN2', x: 0, y: 82, side: 'left', electricalType: 'digital', optional: true },
    { id: 'in3', name: 'IN3 (Active LOW Ch3)', shortLabel: 'IN3', x: 0, y: 106, side: 'left', electricalType: 'digital', optional: true },
    { id: 'in4', name: 'IN4 (Active LOW Ch4)', shortLabel: 'IN4', x: 0, y: 130, side: 'left', electricalType: 'digital', optional: true },
    { id: 'vcc', name: 'VCC (+5V Coil & Logic)', shortLabel: 'VCC', x: 0, y: 154, side: 'left', electricalType: 'power', maxVoltage: 5.5 },
    { id: 'com1', name: 'CH1 COM', shortLabel: 'COM1', x: 170, y: 24, side: 'right', electricalType: 'passive', optional: true },
    { id: 'no1', name: 'CH1 NO (Normally Open)', shortLabel: 'NO1', x: 170, y: 44, side: 'right', electricalType: 'passive', optional: true },
    { id: 'com2', name: 'CH2 COM', shortLabel: 'COM2', x: 170, y: 68, side: 'right', electricalType: 'passive', optional: true },
    { id: 'no2', name: 'CH2 NO', shortLabel: 'NO2', x: 170, y: 88, side: 'right', electricalType: 'passive', optional: true },
    { id: 'com3', name: 'CH3 COM', shortLabel: 'COM3', x: 170, y: 112, side: 'right', electricalType: 'passive', optional: true },
    { id: 'no3', name: 'CH3 NO', shortLabel: 'NO3', x: 170, y: 132, side: 'right', electricalType: 'passive', optional: true },
    { id: 'com4', name: 'CH4 COM', shortLabel: 'COM4', x: 170, y: 156, side: 'right', electricalType: 'passive', optional: true },
    { id: 'no4', name: 'CH4 NO', shortLabel: 'NO4', x: 170, y: 176, side: 'right', electricalType: 'passive', optional: true },
  ],
  bomSpec: () => ({
    partName: '4-Channel 5V Opto-Isolated Relay Module',
    partNumber: 'REL-4CH-5V',
    valueLabel: '4× 10A 250VAC SPDT',
    category: 'Drivers & ICs',
    approxCostUsd: 4.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const gnd = runtime.pinVoltages.gnd ?? 0;
    const vcc = (runtime.pinVoltages.vcc ?? 0) - gnd;
    const powered = vcc >= 4.0;
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `r4ch_sup_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 220, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    for (let ch = 1; ch <= 4; ch++) {
      const inV = runtime.pinVoltages[`in${ch}`];
      const activeLow = powered && inV !== undefined && (inV - gnd) < 2.0;
      elements.push({
        kind: 'resistor',
        id: `r4ch_sw${ch}_${instance.instanceId}`,
        nodeA: pinNetMap[`com${ch}`],
        nodeB: pinNetMap[`no${ch}`],
        resistance: activeLow ? 0.05 : 1_000_000_000,
        pinAId: `com${ch}`,
        pinBId: `no${ch}`,
      });
    }
    return elements;
  },
  getLiveReading: (runtime) => {
    const gnd = runtime.pinVoltages.gnd ?? 0;
    const powered = (runtime.pinVoltages.vcc ?? 0) - gnd >= 4.0;
    const onCount = powered ? [1, 2, 3, 4].filter((ch) => runtime.pinVoltages[`in${ch}`] !== undefined && (runtime.pinVoltages[`in${ch}`] - gnd) < 2.0).length : 0;
    return { label: powered ? `${onCount}/4 RELAYS ON` : 'Unpowered (<4V)', status: 'normal' };
  },
  renderSvg: ({ isRunning, runtime }) => {
    const gnd = runtime.pinVoltages.gnd ?? 0;
    const powered = isRunning && (runtime.pinVoltages.vcc ?? 0) - gnd >= 4.0;
    return (
      <g>
        <rect x={8} y={6} width={154} height={184} rx={5} fill="#172554" stroke="#0b0e14" strokeWidth={2.4} />
        {/* 4 Blue Songle SRD-05VDC Cubes + 4 Green Screw Terminal Blocks */}
        {[0, 1, 2, 3].map((ch) => {
          const y = 18 + ch * 42;
          const active = powered && runtime.pinVoltages[`in${ch + 1}`] !== undefined && (runtime.pinVoltages[`in${ch + 1}`] - gnd) < 2.0;
          return (
            <g key={ch}>
              <rect x={44} y={y} width={68} height={36} rx={3} fill="#0284c7" stroke="#0b0e14" strokeWidth={1.8} />
              <text x={78} y={y + 18} textAnchor="middle" fill="#e0f2fe" fontSize={6} fontWeight={800} fontFamily="JetBrains Mono, monospace">SRD-05V K{ch + 1}</text>
              <circle cx={34} cy={y + 18} r={3.5} fill={active ? '#ef4444' : '#334155'} stroke="#0b0e14" strokeWidth={1} />
              <rect x={122} y={y + 2} width={34} height={32} rx={2} fill="#15803d" stroke="#0b0e14" strokeWidth={1.6} />
              <circle cx={139} cy={y + 11} r={4.2} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1} />
              <circle cx={139} cy={y + 25} r={4.2} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1} />
            </g>
          );
        })}
        <text x={22} y={178} fill="#93c5fd" fontSize={5.4} fontWeight={800} fontFamily="JetBrains Mono, monospace">4CH OPTO</text>
      </g>
    );
  },
};
