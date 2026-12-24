import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface Mpu6050Props extends Record<string, unknown> {
  pitchDeg: number;
}

export const mpu6050Part: PartDefinition<Mpu6050Props> = {
  id: 'mpu6050',
  name: 'MPU-6050 IMU (GY-521)',
  category: 'ic',
  description: '6-axis gyroscope + accelerometer I2C IMU breakout board (GY-521, 8-pin header).',
  pinoutNote:
    'InvenSense GY-521 MPU-6050 8-pin breakout (left edge top-to-bottom): VCC (3.3V–5V), GND, SCL, SDA, XDA, XCL, AD0 (I2C addr LSB), INT. Simplified behavioral DC model.',
  tags: ['mpu6050', 'gy-521', 'imu', 'gyro', 'accelerometer', 'i2c', 'drone'],
  width: 110,
  height: 145,
  defaultProps: { pitchDeg: 0 },
  propertySchema: [
    { key: 'pitchDeg', label: 'Simulated Pitch Tilt', type: 'number', unit: '°', min: -90, max: 90, step: 5 },
  ],
  pins: [
    { id: 'vcc', name: 'Pin 1: VCC (3.3V–5V)', shortLabel: 'VCC', x: 0, y: 18, side: 'left', electricalType: 'power', maxVoltage: 5.5 },
    { id: 'gnd', name: 'Pin 2: GND (0V)', shortLabel: 'GND', x: 0, y: 34, side: 'left', electricalType: 'ground' },
    { id: 'scl', name: 'Pin 3: SCL (I2C Clock)', shortLabel: 'SCL', x: 0, y: 50, side: 'left', electricalType: 'digital', maxVoltage: 3.8, optional: true },
    { id: 'sda', name: 'Pin 4: SDA (I2C Data)', shortLabel: 'SDA', x: 0, y: 66, side: 'left', electricalType: 'digital', maxVoltage: 3.8, optional: true },
    { id: 'xda', name: 'Pin 5: XDA (Aux I2C Data)', shortLabel: 'XDA', x: 0, y: 82, side: 'left', electricalType: 'digital', optional: true },
    { id: 'xcl', name: 'Pin 6: XCL (Aux I2C Clock)', shortLabel: 'XCL', x: 0, y: 98, side: 'left', electricalType: 'digital', optional: true },
    { id: 'ad0', name: 'Pin 7: AD0 (I2C Addr 0x68/0x69)', shortLabel: 'AD0', x: 0, y: 114, side: 'left', electricalType: 'digital', optional: true },
    { id: 'int', name: 'Pin 8: INT (Data Ready Interrupt)', shortLabel: 'INT', x: 0, y: 130, side: 'left', electricalType: 'output', optional: true },
  ],
  bomSpec: () => ({
    partName: 'MPU-6050 6-Axis IMU Breakout',
    partNumber: 'GY-521',
    valueLabel: 'I2C Gyro + Accel (8-Pin)',
    category: 'Drivers & ICs',
    approxCostUsd: 2.2,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `mpu_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1200, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    for (const p of ['scl', 'sda', 'xda', 'xcl', 'ad0', 'int']) {
      elements.push({ kind: 'resistor', id: `mpu_${p}_${instance.instanceId}`, nodeA: pinNetMap[p], nodeB: pinNetMap.gnd, resistance: p === 'scl' || p === 'sda' ? 4700 : 100_000, pinAId: p });
    }
    if (vcc >= 3.0) {
      elements.push({ kind: 'voltage_source', id: `mpu_int_${instance.instanceId}`, posNode: pinNetMap.int, negNode: pinNetMap.gnd, voltage: 3.3, seriesResistance: 220, posPinId: 'int' });
    }
    return elements;
  },
  getLiveReading: (runtime, props) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc >= 3.0 ? `Pitch ${props.pitchDeg}° • 0x68` : `Unpowered (${formatVoltage(vcc)})`,
      status: vcc > 5.5 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, connectedPins, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if ((connectedPins.scl || connectedPins.sda) && (!connectedPins.vcc || !connectedPins.gnd)) {
        diagnostics.push({
          id: `mpu_pwr_${instance.instanceId}`,
          severity: 'error',
          title: 'MPU-6050 Missing Power or Ground',
          message: 'I2C bus is connected, but VCC and GND must be powered.',
          fixHint: 'Connect VCC to 5V or 3.3V and GND to ground.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
          wireIds: [],
        });
      } else if (vcc > 5.5) {
        diagnostics.push({
          id: `mpu_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'MPU-6050 Over-Voltage!',
          message: `Supply voltage (${formatVoltage(vcc)}) exceeds GY-521's 5.5V ceiling.`,
          fixHint: 'Power VCC from a regulated 5V or 3.3V rail.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const on = isRunning && vcc >= 3.0;
    const lbls = ['VCC', 'GND', 'SCL', 'SDA', 'XDA', 'XCL', 'AD0', 'INT'];
    return (
      <g>
        <rect x="6" y="4" width="98" height="137" rx="8" fill="#1d4ed8" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
        {lbls.map((l, i) => (
          <g key={l}>
            <circle cx="0" cy={18 + i * 16} r="3" fill="#fbbf24" />
            <line x1="0" y1={18 + i * 16} x2="10" y2={18 + i * 16} stroke="#fbbf24" strokeWidth="2" />
            <text x="14" y={20.5 + i * 16} fill={l === 'GND' ? '#2dd4bf' : l === 'VCC' ? '#fb923c' : '#e2e8f0'} fontSize="5.8" fontFamily="JetBrains Mono, monospace">
              {l}
            </text>
          </g>
        ))}
        {/* QFN-24 MPU-6050 IC & Axis Silkscreen */}
        <rect x="48" y="48" width="28" height="28" rx="3" fill="#18181b" stroke="#64748b" strokeWidth="1" />
        <circle cx="88" cy="20" r="3.5" fill={on ? '#22c55e' : '#052e16'} />
        <text x="64" y="96" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">MPU6050</text>
        <text x="64" y="108" textAnchor="middle" fill="#bae6fd" fontSize="6.5" fontFamily="JetBrains Mono, monospace">{instance.props.pitchDeg}° PITCH</text>
      </g>
    );
  },
};
