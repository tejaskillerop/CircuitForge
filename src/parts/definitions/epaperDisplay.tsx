import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: Waveshare 2.9" E-Paper Module (296x128 SPI, 8 pins)
 */
const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V Power)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'din', name: 'DIN (SPI MOSI)', shortLabel: 'DIN', type: 'digital' },
    { id: 'clk', name: 'CLK (SPI SCK)', shortLabel: 'CLK', type: 'digital' },
    { id: 'cs', name: 'CS (Chip Select)', shortLabel: 'CS', type: 'digital' },
    { id: 'dc', name: 'DC (Data/Command)', shortLabel: 'DC', type: 'digital' },
    { id: 'rst', name: 'RST (External Reset)', shortLabel: 'RST', type: 'digital' },
    { id: 'busy', name: 'BUSY (Status Output)', shortLabel: 'BUSY', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 136, startOffset: 24, pitch: 18 }
);

export const epaperDisplayPart: PartDefinition<{ textLine: string }> = {
  id: 'epaper-display',
  name: '2.9" E-Paper Display',
  category: 'output',
  description: 'Waveshare 296×128 bistable E-Ink SPI module that holds its crisp matte paper-like image with zero power.',
  pinoutNote:
    'Datasheet Ref: Waveshare 2.9" e-Paper 8-pin SPI header (VCC, GND, DIN, CLK, CS, DC, RST, BUSY). Accepts 3.3V–5V. Simplified persistent e-ink model.',
  tags: ['epaper', 'e-ink', 'eink', 'waveshare', 'display', 'spi'],
  width: 174,
  height: 136,
  defaultProps: { textLine: 'E-INK 296x128 OK' },
  propertySchema: [{ key: 'textLine', label: 'E-Paper Text', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Waveshare 2.9" E-Paper SPI Module',
    partNumber: 'WS-EPD-2.9',
    valueLabel: '296×128 Bistable SPI',
    category: 'LEDs & Displays',
    approxCostUsd: 16.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `epd_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 450, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: (runtime) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc >= 3.0 ? `REFRESH READY (${vcc.toFixed(1)}V)` : 'IDLE (IMAGE HELD 0µA)',
      status: vcc > 5.5 ? 'danger' : 'normal',
    };
  },
  renderSvg: ({ instance }) => (
    <g>
      <rect x={8} y={8} width={158} height={118} rx={4} fill="#1d4ed8" stroke="#0b0e14" strokeWidth={2.4} />
      {[[15, 15], [159, 15], [15, 119], [159, 119]].map(([mx, my], i) => (
        <circle key={i} cx={mx} cy={my} r={3} fill="#d97706" stroke="#0b0e14" strokeWidth={1} />
      ))}
      {/* Crisp Matte Paper-White Electrophoretic Ink Glass */}
      <rect x={18} y={18} width={138} height={82} rx={2} fill="#f1f5f9" stroke="#0b0e14" strokeWidth={2} />
      <rect x={22} y={22} width={130} height={74} rx={1} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1} />
      <rect x={64} y={100} width={46} height={10} fill="#d97706" stroke="#0b0e14" strokeWidth={1.2} />
      <text x={87} y={46} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={900} fontFamily="JetBrains Mono, monospace">E-PAPER MODULE</text>
      <line x1={32} y1={52} x2={142} y2={52} stroke="#0f172a" strokeWidth={1.2} />
      <text x={87} y={73} textAnchor="middle" fill="#0f172a" fontSize={9.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">
        {String(instance.props.textLine ?? 'E-INK 296x128 OK').slice(0, 16)}
      </text>
      <text x={87} y={122} textAnchor="middle" fill="#e0f2fe" fontSize={5.2} fontWeight={700} fontFamily="JetBrains Mono, monospace">
        VCC GND DIN CLK CS DC RST BUSY
      </text>
    </g>
  ),
};
