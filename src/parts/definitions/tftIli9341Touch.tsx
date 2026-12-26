import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: 2.8" SPI TFT Touch Display (ILI9341 LCD + XPT2046 Resistive Touch, 14-pin MSP2807)
 */
const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'Pin 1: VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'Pin 2: GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'cs', name: 'Pin 3: LCD CS', shortLabel: 'CS', type: 'digital', maxV: 3.6 },
    { id: 'reset', name: 'Pin 4: LCD RESET', shortLabel: 'RST', type: 'digital', maxV: 3.6 },
    { id: 'dc', name: 'Pin 5: LCD DC/RS', shortLabel: 'DC', type: 'digital', maxV: 3.6 },
    { id: 'mosi', name: 'Pin 6: SDI (MOSI)', shortLabel: 'MOSI', type: 'digital', maxV: 3.6 },
    { id: 'sck', name: 'Pin 7: SCK (SPI Clock)', shortLabel: 'SCK', type: 'digital', maxV: 3.6 },
    { id: 'led', name: 'Pin 8: LED Backlight', shortLabel: 'LED', type: 'power', maxV: 3.6 },
    { id: 'miso', name: 'Pin 9: SDO (MISO)', shortLabel: 'MISO', type: 'digital', maxV: 3.6 },
    { id: 't_clk', name: 'Pin 10: Touch T_CLK', shortLabel: 'TCLK', type: 'digital', maxV: 3.6 },
    { id: 't_cs', name: 'Pin 11: Touch T_CS', shortLabel: 'TCS', type: 'digital', maxV: 3.6 },
    { id: 't_din', name: 'Pin 12: Touch T_DIN', shortLabel: 'TDIN', type: 'digital', maxV: 3.6 },
    { id: 't_do', name: 'Pin 13: Touch T_DO', shortLabel: 'TDO', type: 'digital', maxV: 3.6 },
    { id: 't_irq', name: 'Pin 14: Touch T_IRQ', shortLabel: 'TIRQ', type: 'digital', maxV: 3.6 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 158, startOffset: 22, pitch: 16 }
);

export const tftIli9341TouchPart: PartDefinition<{ textLine: string }> = {
  id: 'tft-ili9341-touch',
  name: '2.8" ILI9341 TFT Touch',
  category: 'output',
  description: '240×320 SPI color TFT display with XPT2046 resistive touchscreen controller (14-pin MSP2807 layout).',
  pinoutNote:
    'Datasheet Ref: ILI9341 + XPT2046 14-pin header (VCC, GND, CS, RESET, DC, MOSI, SCK, LED, MISO, T_CLK, T_CS, T_DIN, T_DO, T_IRQ). 3.3V SPI logic. Simplified behavioral display/touch model.',
  tags: ['tft', 'ili9341', 'xpt2046', 'touch', 'touchscreen', 'spi', 'display'],
  width: 252,
  height: 158,
  defaultProps: { textLine: 'TOUCH READY 240x320' },
  propertySchema: [{ key: 'textLine', label: 'Screen Message', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({
    partName: '2.8" ILI9341 SPI TFT + XPT2046 Touch',
    partNumber: 'MSP2807-ILI9341',
    valueLabel: '240×320 • 3.3V SPI • 14-Pin',
    category: 'LEDs & Displays',
    approxCostUsd: 9.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ili_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 120, pinAId: 'vcc', pinBId: 'gnd' },
    { kind: 'resistor', id: `ili_led_${instance.instanceId}`, nodeA: pinNetMap.led, nodeB: pinNetMap.gnd, resistance: 180, pinAId: 'led' },
  ],
  getLiveReading: (runtime) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc >= 3.0 ? `240×320 TFT ON (${vcc.toFixed(1)}V)` : 'Unpowered',
      status: vcc > 5.5 ? 'danger' : 'normal',
    };
  },
  renderSvg: ({ instance, isRunning, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const on = isRunning && vcc >= 3.0;
    return (
      <g>
        <rect x={8} y={8} width={236} height={142} rx={5} fill="#991b1b" stroke="#0b0e14" strokeWidth={2.4} />
        {[[16, 16], [236, 16], [16, 142], [236, 142]].map(([mx, my], i) => (
          <circle key={i} cx={mx} cy={my} r={3.5} fill="#d97706" stroke="#0b0e14" strokeWidth={1.1} />
        ))}
        <rect x={24} y={16} width={204} height={116} rx={3} fill="#090d16" stroke="#0b0e14" strokeWidth={2} />
        <rect x={30} y={22} width={192} height={104} rx={2} fill={on ? '#0f172a' : '#1e293b'} />
        <rect x={36} y={28} width={180} height={18} rx={2} fill={on ? '#ff7a3d' : '#334155'} />
        <text x={126} y={40} textAnchor="middle" fill="#ffffff" fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">
          ILI9341 TOUCH
        </text>
        <text x={126} y={76} textAnchor="middle" fill={on ? '#38bdf8' : '#64748b'} fontSize={10} fontWeight={800} fontFamily="JetBrains Mono, monospace">
          {String(instance.props.textLine ?? 'TOUCH READY').slice(0, 20)}
        </text>
        <rect x={90} y={96} width={72} height={20} rx={4} fill={on ? '#22c55e' : '#334155'} stroke="#0b0e14" strokeWidth={1.2} />
        <text x={126} y={109} textAnchor="middle" fill="#0f172a" fontSize={7} fontWeight={900}>[ TAP BUTTON ]</text>
      </g>
    );
  },
};
