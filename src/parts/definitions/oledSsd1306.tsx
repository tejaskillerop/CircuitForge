import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface OledProps extends Record<string, unknown> {
  textLine: string;
}

export const oledSsd1306Part: PartDefinition<OledProps> = {
  id: 'oled-ssd1306',
  name: '0.96" OLED (SSD1306)',
  category: 'output',
  description: '128×64 monochrome I2C OLED display (4-pin SSD1306 module, 3.3V–5V tolerant).',
  pinoutNote:
    'Common SSD1306 0.96" 4-pin I2C header (top left-to-right): 1 = GND, 2 = VCC (3.3V–5V), 3 = SCL (I2C Clock), 4 = SDA (I2C Data). Note: Some 0.96" PCBs swap Pin 1/2 to VCC-GND-SCL-SDA — always inspect PCB silkscreen before powering!',
  tags: ['oled', 'ssd1306', '128x64', 'i2c', 'display', 'screen'],
  width: 130,
  height: 110,
  defaultProps: { textLine: 'OLED 128x64 OK' },
  propertySchema: [
    { key: 'textLine', label: 'OLED Display Message', type: 'text' },
  ],
  pins: [
    { id: 'gnd', name: 'Pin 1: GND (0V)', shortLabel: 'GND', x: 35, y: 0, side: 'top', electricalType: 'ground' },
    { id: 'vcc', name: 'Pin 2: VCC (3.3V–5V)', shortLabel: 'VCC', x: 55, y: 0, side: 'top', electricalType: 'power', maxVoltage: 5.5 },
    { id: 'scl', name: 'Pin 3: SCL (I2C Clock)', shortLabel: 'SCL', x: 75, y: 0, side: 'top', electricalType: 'digital', optional: true },
    { id: 'sda', name: 'Pin 4: SDA (I2C Data)', shortLabel: 'SDA', x: 95, y: 0, side: 'top', electricalType: 'digital', optional: true },
  ],
  bomSpec: () => ({
    partName: '0.96" I2C OLED Display (128×64 SSD1306)',
    partNumber: 'SSD1306-096-I2C',
    valueLabel: '3.3–5V • I2C 0x3C',
    category: 'Output',
    approxCostUsd: 3.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `oled_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 280, pinAId: 'vcc', pinBId: 'gnd' },
      { kind: 'resistor', id: `oled_scl_${instance.instanceId}`, nodeA: pinNetMap.scl, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'scl' },
      { kind: 'resistor', id: `oled_sda_${instance.instanceId}`, nodeA: pinNetMap.sda, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'sda' },
    ];
    return elements;
  },
  getLiveReading: (runtime) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc >= 3.0 ? `ON 0x3C (${formatVoltage(vcc)})` : `Unpowered (${formatVoltage(vcc)})`,
      status: vcc > 5.5 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, connectedPins, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if ((connectedPins.scl || connectedPins.sda) && (!connectedPins.vcc || !connectedPins.gnd)) {
        diagnostics.push({
          id: `oled_pwr_${instance.instanceId}`,
          severity: 'error',
          title: 'SSD1306 OLED Missing Power/GND',
          message: 'SCL/SDA lines are wired, but VCC and GND are not both connected.',
          fixHint: 'Connect Pin 1 (GND) to ground and Pin 2 (VCC) to 3.3V or 5V.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
          wireIds: [],
        });
      } else if (vcc > 5.5) {
        diagnostics.push({
          id: `oled_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'SSD1306 Over-Voltage!',
          message: `Supply voltage (${formatVoltage(vcc)}) exceeds the 5.5V ceiling.`,
          fixHint: 'Power the OLED from 3.3V or 5V.',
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
    const lbls = ['GND', 'VCC', 'SCL', 'SDA'];
    return (
      <g>
        <rect x="6" y="4" width="118" height="102" rx="8" fill="#1e3a8a" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
        <rect x="25" y="1" width="80" height="10" rx="3" fill="#0f172a" />
        {lbls.map((l, i) => (
          <text key={l} x={35 + i * 20} y="20" textAnchor="middle" fill={l === 'GND' ? '#2dd4bf' : l === 'VCC' ? '#fb923c' : '#e2e8f0'} fontSize="5.6" fontFamily="JetBrains Mono, monospace">
            {l}
          </text>
        ))}
        {/* Black Glass OLED Active Screen */}
        <rect x="14" y="25" width="102" height="72" rx="4" fill="#020617" stroke="#475569" strokeWidth="1.2" />
        <rect x="18" y="29" width="94" height="14" rx="2" fill={on ? '#facc15' : '#1e293b'} fillOpacity={on ? 0.25 : 0.4} />
        <text x="65" y="39" textAnchor="middle" fill={on ? '#fde047' : '#475569'} fontSize="7" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          CIRCUITFORGE
        </text>
        <text x="65" y="64" textAnchor="middle" fill={on ? '#38bdf8' : '#334155'} fontSize="8.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          {String(instance.props.textLine ?? 'OLED 128x64 OK').slice(0, 14)}
        </text>
        <path d="M 24 84 L 40 84 L 48 74 L 58 88 L 68 78 L 80 84 L 104 84" fill="none" stroke={on ? '#38bdf8' : '#1e293b'} strokeWidth="1.6" />
      </g>
    );
  },
};
