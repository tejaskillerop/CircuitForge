import { PartDefinition } from '../types';

/**
 * Datasheet Reference: NXP PCA9685 16-Channel 12-Bit PWM Servo Driver Breakout
 * Left control header: GND, OE, SCL, SDA, VCC, V+ | Right sample PWM channels: PWM0..PWM3
 */
export const pca9685Part: PartDefinition<{ dutyPct: number }> = {
  id: 'pca9685',
  name: 'PCA9685 16-Ch Servo Driver',
  category: 'ic',
  description: 'I2C 16-channel 12-bit PWM/servo driver breakout with external V+ servo power screw terminal (0x40).',
  pinoutNote:
    'Datasheet Ref: PCA9685 module (Left: GND, OE, SCL, SDA, VCC, V+; PWM0–PWM3 exposed sample outputs). Keep logic VCC (3.3V–5V) separate from high-current servo rail V+. Simplified I2C PWM generator.',
  tags: ['pca9685', 'servo', 'pwm', '16-channel', 'i2c', 'driver', 'robotics'],
  width: 154,
  height: 124,
  defaultProps: { dutyPct: 50 },
  propertySchema: [
    { key: 'dutyPct', label: 'Simulated PWM Duty / Angle', type: 'number', unit: '%', min: 0, max: 100, step: 10 },
  ],
  pins: [
    { id: 'gnd', name: 'GND (Common Ground)', shortLabel: 'GND', x: 0, y: 18, side: 'left', electricalType: 'ground' },
    { id: 'oe', name: 'OE (Active-LOW Output Enable)', shortLabel: 'OE', x: 0, y: 36, side: 'left', electricalType: 'digital', optional: true },
    { id: 'scl', name: 'SCL (I2C Clock 0x40)', shortLabel: 'SCL', x: 0, y: 54, side: 'left', electricalType: 'digital' },
    { id: 'sda', name: 'SDA (I2C Data 0x40)', shortLabel: 'SDA', x: 0, y: 72, side: 'left', electricalType: 'digital' },
    { id: 'vcc', name: 'VCC (Logic 3.3V–5V)', shortLabel: 'VCC', x: 0, y: 90, side: 'left', electricalType: 'power', maxVoltage: 5.5 },
    { id: 'vplus', name: 'V+ (External Servo Supply)', shortLabel: 'V+', x: 0, y: 108, side: 'left', electricalType: 'power', maxVoltage: 6.5, optional: true },
    { id: 'pwm0', name: 'Channel 0 PWM Out', shortLabel: 'PWM0', x: 154, y: 26, side: 'right', electricalType: 'pwm', optional: true },
    { id: 'pwm1', name: 'Channel 1 PWM Out', shortLabel: 'PWM1', x: 154, y: 50, side: 'right', electricalType: 'pwm', optional: true },
    { id: 'pwm2', name: 'Channel 2 PWM Out', shortLabel: 'PWM2', x: 154, y: 74, side: 'right', electricalType: 'pwm', optional: true },
    { id: 'pwm3', name: 'Channel 3 PWM Out', shortLabel: 'PWM3', x: 154, y: 98, side: 'right', electricalType: 'pwm', optional: true },
  ],
  bomSpec: () => ({
    partName: 'PCA9685 16-Ch 12-Bit PWM Servo Driver',
    partNumber: 'ADA-815-PCA9685',
    valueLabel: '16-Ch PWM • I2C 0x40',
    category: 'Drivers & ICs',
    approxCostUsd: 3.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const oeLow = (runtime.pinVoltages.oe ?? 0) < 2.0;
    const duty = Math.max(0, Math.min(100, Number(instance.props.dutyPct ?? 50))) / 100;
    const vOut = vcc >= 2.5 && oeLow ? duty * Math.min(5, vcc) : 0;
    return [
      { kind: 'resistor', id: `pca_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 800, pinAId: 'vcc', pinBId: 'gnd' },
      ...(['pwm0', 'pwm1', 'pwm2', 'pwm3'] as const).map((pid) => ({
        kind: 'voltage_source' as const,
        id: `pca_${pid}_${instance.instanceId}`,
        posNode: pinNetMap[pid],
        negNode: pinNetMap.gnd,
        voltage: vOut,
        seriesResistance: 35,
        posPinId: pid,
      })),
    ];
  },
  getLiveReading: (runtime, props) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc >= 2.5 ? `0x40 ACTIVE (${props.dutyPct}% PWM)` : 'Unpowered',
      status: vcc > 5.5 ? 'danger' : 'normal',
    };
  },
  renderSvg: ({ instance }) => (
    <g>
      <rect x={8} y={6} width={138} height={112} rx={5} fill="#0f4c5c" stroke="#0b0e14" strokeWidth={2.4} />
      {[[16, 14], [138, 14], [16, 110], [138, 110]].map(([mx, my], i) => (
        <circle key={i} cx={mx} cy={my} r={3.2} fill="#d97706" stroke="#0b0e14" strokeWidth={1} />
      ))}
      {/* Green Servo V+ Screw Terminal + Black Bulk Filter Cap */}
      <rect x={54} y={12} width={38} height={22} rx={2} fill="#15803d" stroke="#0b0e14" strokeWidth={1.6} />
      <circle cx={65} cy={23} r={4} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1} />
      <circle cx={81} cy={23} r={4} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1} />
      <circle cx={110} cy={25} r={10} fill="#181b20" stroke="#0b0e14" strokeWidth={1.8} />
      {/* TSSOP-28 PCA9685 IC */}
      <rect x={52} y={48} width={48} height={32} rx={2} fill="#181b20" stroke="#0b0e14" strokeWidth={1.8} />
      <text x={76} y={64} textAnchor="middle" fill="#f8fafc" fontSize={7.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">PCA9685</text>
      <text x={76} y={74} textAnchor="middle" fill="#5eead4" fontSize={5.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">{instance.props.dutyPct}% PWM</text>
      {/* Bank Pin Colors */}
      {[26, 50, 74, 98].map((py, idx) => (
        <g key={py}>
          <rect x={120} y={py - 4} width={22} height={8} rx={1.5} fill="#ff7a3d" stroke="#0b0e14" strokeWidth={1} />
          <text x={115} y={py + 2.5} textAnchor="end" fill="#cbd5e1" fontSize={5.4} fontWeight={700}>CH{idx}</text>
        </g>
      ))}
    </g>
  ),
};
