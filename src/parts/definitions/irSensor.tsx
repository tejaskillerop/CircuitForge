import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface IrSensorProps extends Record<string, unknown> {
  obstacleDetected: boolean;
}

export const irSensorPart: PartDefinition<IrSensorProps> = {
  id: 'ir-sensor',
  name: 'IR Obstacle Sensor',
  category: 'input',
  description: 'FC-51 infrared proximity/line sensor — click on canvas to toggle obstacle or dark-line detection.',
  pinoutNote:
    'FC-51 / HW-201 3-pin breakout (left-to-right): 1 = OUT (Active-LOW 0V on reflection), 2 = GND, 3 = VCC (3.3V–5V). Note: Some 3-pin modules reverse OUT and VCC — check PCB silkscreen.',
  tags: ['ir', 'infrared', 'line follower', 'obstacle', 'fc-51', 'sensor', 'robot'],
  width: 90,
  height: 75,
  defaultProps: {
    obstacleDetected: true,
  },
  propertySchema: [
    { key: 'obstacleDetected', label: 'Obstacle / Reflection Detected', type: 'boolean' },
  ],
  pins: [
    { id: 'out', name: 'Pin 1: OUT (Active-LOW)', shortLabel: 'OUT', x: 25, y: 75, side: 'bottom', electricalType: 'digital' },
    { id: 'gnd', name: 'Pin 2: GND (0V)', shortLabel: 'GND', x: 45, y: 75, side: 'bottom', electricalType: 'ground' },
    { id: 'vcc', name: 'Pin 3: VCC (3.3–5V)', shortLabel: 'VCC', x: 65, y: 75, side: 'bottom', electricalType: 'power', maxVoltage: 5.5 },
  ],
  bomSpec: () => ({
    partName: 'FC-51 IR Obstacle / Line Sensor Module',
    partNumber: 'FC-51-IR',
    valueLabel: '3.3–5V Active-LOW',
    category: 'Input',
    approxCostUsd: 1.1,
  }),
  onCanvasInteract: (instance, action) => {
    if (action.type === 'toggle') return { obstacleDetected: !instance.props.obstacleDetected };
    return undefined;
  },
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const hasPrevPass = runtime.pinVoltages.vcc !== undefined;
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const powered = hasPrevPass ? vcc >= 3.0 && vcc <= 5.8 : true;
    const rail = hasPrevPass ? vcc : 5.0;
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `ir_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 500, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    if (powered) {
      const detected = Boolean(instance.props.obstacleDetected);
      elements.push({
        kind: 'voltage_source',
        id: `ir_out_${instance.instanceId}`,
        posNode: pinNetMap.out,
        negNode: pinNetMap.gnd,
        voltage: detected ? 0.1 : rail,
        seriesResistance: 100,
        posPinId: 'out',
      });
    } else {
      elements.push({ kind: 'resistor', id: `ir_out_off_${instance.instanceId}`, nodeA: pinNetMap.out, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'out' });
    }
    return elements;
  },
  getLiveReading: (runtime, props) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    if (vcc < 3.0) return { label: 'Unpowered', status: 'normal' };
    return {
      label: props.obstacleDetected ? 'DETECTED (OUT LOW 0.1V)' : `CLEAR (OUT ${formatVoltage(vcc)})`,
      status: vcc > 5.5 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, connectedPins, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if (connectedPins.out && (!connectedPins.vcc || !connectedPins.gnd)) {
        diagnostics.push({
          id: `ir_pwr_${instance.instanceId}`,
          severity: 'error',
          title: 'IR Sensor Power Missing',
          message: 'OUT is wired, but VCC and GND must both be powered for the LM393 comparator and IR emitter to work.',
          fixHint: 'Connect VCC to 5V and GND to ground.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [
            { partInstanceId: instance.instanceId, pinId: 'vcc' },
            { partInstanceId: instance.instanceId, pinId: 'gnd' },
          ],
          wireIds: [],
        });
      } else if (vcc > 5.5) {
        diagnostics.push({
          id: `ir_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'IR Sensor Over-Voltage!',
          message: `VCC (${formatVoltage(vcc)}) exceeds the 5.5V limit for the IR LED and LM393 comparator module.`,
          fixHint: 'Use a regulated 5V or 3.3V supply.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance }) => {
    const detected = Boolean(instance.props.obstacleDetected);
    return (
      <g className="cursor-pointer">
        {[25, 45, 65].map((x) => (
          <g key={x}>
            <line x1={x} y1="54" x2={x} y2="75" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
            <line x1={x} y1="54" x2={x} y2="75" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ))}
        <rect x="8" y="14" width="74" height="42" rx="4" fill="#172554" stroke="#0b0e14" strokeWidth="2.4" />
        {/* IR Emitter (clear) & Photodiode Receiver (black) */}
        <circle cx="32" cy="11" r="6.5" fill="#93c5fd" stroke="#0b0e14" strokeWidth="1.8" />
        <circle cx="58" cy="11" r="6.5" fill="#0f172a" stroke="#0b0e14" strokeWidth="1.8" />
        {/* Trim pot + status LED */}
        <rect x="34" y="24" width="22" height="18" rx="2" fill="#2563eb" stroke="#0b0e14" strokeWidth="1.4" />
        <circle cx="45" cy="33" r="5" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.2" />
        <circle cx="20" cy="33" r="3.5" fill={detected ? '#22c55e' : '#14532d'} stroke="#0b0e14" strokeWidth="1" />
        <text x="68" y="36" textAnchor="middle" fill="#f8fafc" fontSize="6" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          {detected ? 'HIT' : 'CLR'}
        </text>
        <text x="25" y="68" textAnchor="middle" fill="#38bdf8" fontSize="5.8" fontWeight="800">OUT</text>
        <text x="45" y="68" textAnchor="middle" fill="#2dd4bf" fontSize="5.8" fontWeight="800">GND</text>
        <text x="65" y="68" textAnchor="middle" fill="#fb923c" fontSize="5.8" fontWeight="800">VCC</text>
      </g>
    );
  },
};
