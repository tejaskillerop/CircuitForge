import { PartDefinition } from '../types';

/**
 * Datasheet Reference: ams AS5600 12-Bit Contactless Magnetic Rotary Encoder Breakout
 * Top header: VCC, OUT, GND; Bottom header: DIR, SCL, SDA, GPO (7 pins total).
 */
export const as5600Part: PartDefinition<{ angleDeg: number }> = {
  id: 'as5600',
  name: 'AS5600 Magnetic Encoder',
  category: 'input',
  description: '12-bit contactless Hall magnetic rotary angle sensor (0°–360°) with ratiometric analog OUT and I2C (0x36).',
  pinoutNote:
    'Datasheet Ref: ams AS5600 GY-AS5600 breakout (Top: VCC, GND, OUT; Bottom: DIR, SCL, SDA, GPO). OUT tracks angleDeg when powered (3.3V–5V); I2C fixed address 0x36.',
  tags: ['as5600', 'encoder', 'magnetic', 'hall', 'angle', 'i2c', 'sensor'],
  width: 98,
  height: 98,
  defaultProps: { angleDeg: 180 },
  propertySchema: [
    { key: 'angleDeg', label: 'Magnet Angle (0°–360°)', type: 'number', unit: '°', min: 0, max: 359, step: 15 },
  ],
  pins: [
    { id: 'vcc', name: 'VCC (3.3V–5V)', shortLabel: 'VCC', x: 24, y: 0, side: 'top', electricalType: 'power', maxVoltage: 5.5 },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', x: 49, y: 0, side: 'top', electricalType: 'ground' },
    { id: 'out', name: 'OUT (Analog / PWM Angle)', shortLabel: 'OUT', x: 74, y: 0, side: 'top', electricalType: 'analog' },
    { id: 'dir', name: 'DIR (Rotation Direction)', shortLabel: 'DIR', x: 19, y: 98, side: 'bottom', electricalType: 'digital', optional: true },
    { id: 'scl', name: 'SCL (I2C Clock 0x36)', shortLabel: 'SCL', x: 39, y: 98, side: 'bottom', electricalType: 'digital', optional: true },
    { id: 'sda', name: 'SDA (I2C Data 0x36)', shortLabel: 'SDA', x: 59, y: 98, side: 'bottom', electricalType: 'digital', optional: true },
    { id: 'gpo', name: 'GPO (Program Option)', shortLabel: 'GPO', x: 79, y: 98, side: 'bottom', electricalType: 'digital', optional: true },
  ],
  bomSpec: () => ({
    partName: 'AS5600 12-Bit Magnetic Angle Sensor',
    partNumber: 'GY-AS5600',
    valueLabel: '12-bit 0x36 • 3.3–5V',
    category: 'Sensors',
    approxCostUsd: 2.2,
  }),
  onCanvasInteract: (instance, action) => {
    if (action.type === 'toggle') return { angleDeg: (Number(instance.props.angleDeg ?? 0) + 45) % 360 };
    return undefined;
  },
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const angle = Math.max(0, Math.min(359, Number(instance.props.angleDeg ?? 180)));
    const outV = vcc >= 3.0 ? (angle / 360) * Math.min(5, vcc) : 0;
    return [
      { kind: 'resistor', id: `as56_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 750, pinAId: 'vcc', pinBId: 'gnd' },
      { kind: 'voltage_source', id: `as56_out_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: outV, seriesResistance: 40, posPinId: 'out' },
    ];
  },
  getLiveReading: (runtime, props) => {
    const v = (runtime.pinVoltages.out ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return { label: `${props.angleDeg}° • OUT ${v.toFixed(2)}V`, status: 'normal' };
  },
  renderSvg: ({ instance }) => {
    const deg = Number(instance.props.angleDeg ?? 180);
    return (
      <g className="cursor-pointer">
        <rect x={8} y={6} width={82} height={86} rx={5} fill="#e2e8f0" stroke="#0b0e14" strokeWidth={2.4} />
        {[[14, 12], [84, 12], [14, 86], [84, 86]].map(([mx, my], i) => (
          <circle key={i} cx={mx} cy={my} r={3} fill="#d97706" stroke="#0b0e14" strokeWidth={1} />
        ))}
        {/* Target Magnet Ring & SOIC-8 AS5600 Chip */}
        <circle cx={49} cy={49} r={22} fill="none" stroke="#ff7a3d" strokeWidth={1.6} strokeDasharray="3 2" />
        <rect x={37} y={37} width={24} height={24} rx={2} fill="#181b20" stroke="#0b0e14" strokeWidth={1.8} />
        <line x1={49} y1={49} x2={49} y2={30} stroke="#ff7a3d" strokeWidth={2.4} strokeLinecap="round" transform={`rotate(${deg} 49 49)`} />
        <text x={49} y={84} textAnchor="middle" fill="#0f172a" fontSize={6} fontWeight={800} fontFamily="JetBrains Mono, monospace">AS5600 {deg}°</text>
      </g>
    );
  },
};
