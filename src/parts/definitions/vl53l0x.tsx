import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: ST VL53L0X Time-of-Flight Laser Ranging Breakout (GY-530 6-pin)
 */
const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (2.8V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C Clock 0x29)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C Data 0x29)', shortLabel: 'SDA', type: 'digital' },
    { id: 'gpio1', name: 'GPIO1 (Interrupt)', shortLabel: 'INT', type: 'output' },
    { id: 'xshut', name: 'XSHUT (Active-LOW Shutdown)', shortLabel: 'SHDN', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 22, pitch: 18 }
);

export const vl53l0xPart: PartDefinition<{ distanceMm: number }> = {
  id: 'vl53l0x',
  name: 'VL53L0X Laser ToF',
  category: 'input',
  description: '940nm Time-of-Flight laser ranging sensor (30 mm – 2000 mm) on GY-530 breakout over I2C (0x29).',
  pinoutNote:
    'Datasheet Ref: ST VL53L0X GY-530 6-pin module (VCC, GND, SCL, SDA, GPIO1, XSHUT). Accepts 2.8–5.5V; I2C addr 0x29. Simplified ranging simulation model.',
  tags: ['vl53l0x', 'tof', 'laser', 'distance', 'ranging', 'i2c', 'sensor'],
  width: 134,
  height: 96,
  defaultProps: { distanceMm: 420 },
  propertySchema: [
    { key: 'distanceMm', label: 'Target Distance', type: 'number', unit: 'mm', min: 30, max: 2000, step: 20 },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: 'VL53L0X Time-of-Flight Laser Sensor',
    partNumber: 'GY-530-VL53L0X',
    valueLabel: '30–2000mm • 940nm ToF',
    category: 'Sensors',
    approxCostUsd: 3.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `vl53_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 260, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: (runtime, props) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc >= 2.6 ? `${props.distanceMm} mm • ToF 0x29` : 'Unpowered',
      status: vcc > 5.5 ? 'danger' : 'normal',
    };
  },
  renderSvg: ({ instance, isRunning, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const active = isRunning && vcc >= 2.6;
    return (
      <g>
        <rect x={10} y={10} width={114} height={74} rx={5} fill="#581c87" stroke="#0b0e14" strokeWidth={2.4} />
        <circle cx={18} cy={47} r={3.5} fill="#d97706" stroke="#0b0e14" strokeWidth={1.1} />
        <circle cx={116} cy={47} r={3.5} fill="#d97706" stroke="#0b0e14" strokeWidth={1.1} />
        {/* Optical LGA-12 Emitter + SPAD Dual Aperture Window */}
        <rect x={44} y={24} width={46} height={24} rx={3} fill="#181b20" stroke="#0b0e14" strokeWidth={2} />
        <circle cx={56} cy={36} r={5} fill={active ? '#dc2626' : '#334155'} stroke="#0b0e14" strokeWidth={1.2} />
        <circle cx={78} cy={36} r={5} fill="#090d16" stroke="#38bdf8" strokeWidth={1.2} />
        <text x={67} y={68} textAnchor="middle" fill="#f8fafc" fontSize={7.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">
          VL53L0X {instance.props.distanceMm}mm
        </text>
      </g>
    );
  },
};
