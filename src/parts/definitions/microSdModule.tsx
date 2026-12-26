import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: Standard 6-Pin MicroSD SPI Module (AMS1117-3.3 + 74LVC125A)
 */
const PINS = buildSingleRowPins(
  [
    { id: 'cs', name: 'CS (SPI Chip Select)', shortLabel: 'CS', type: 'digital' },
    { id: 'sck', name: 'SCK (SPI Clock)', shortLabel: 'SCK', type: 'digital' },
    { id: 'mosi', name: 'MOSI (SPI Data In)', shortLabel: 'MOSI', type: 'digital' },
    { id: 'miso', name: 'MISO (SPI Data Out)', shortLabel: 'MISO', type: 'digital' },
    { id: 'vcc', name: 'VCC (4.5V–5.5V Power)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 108, startOffset: 22, pitch: 18 }
);

export const microSdModulePart: PartDefinition<{ cardInserted: boolean }> = {
  id: 'microsd-module',
  name: 'MicroSD Card Module',
  category: 'ic',
  description: '6-pin SPI MicroSD/SDHC storage reader with onboard AMS1117 3.3V regulator and 74LVC125A 5V level shifter.',
  pinoutNote:
    'Datasheet Ref: Standard HW-125/Catalex 6-pin SPI adapter (CS, SCK, MOSI, MISO, VCC, GND). Accepts 5V VCC & 5V/3.3V SPI signals. Simplified SPI file I/O model.',
  tags: ['microsd', 'sd', 'card', 'storage', 'spi', 'logger'],
  width: 134,
  height: 108,
  defaultProps: { cardInserted: true },
  propertySchema: [{ key: 'cardInserted', label: 'MicroSD Card Seated', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'MicroSD SPI Adapter Module',
    partNumber: 'HW-125-SD',
    valueLabel: '5V In / 3.3V Level Shift',
    category: 'Storage & Communication',
    approxCostUsd: 1.25,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `sd_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 220, pinAId: 'vcc', pinBId: 'gnd' },
    { kind: 'resistor', id: `sd_cs_${instance.instanceId}`, nodeA: pinNetMap.cs, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'cs' },
    { kind: 'resistor', id: `sd_sck_${instance.instanceId}`, nodeA: pinNetMap.sck, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'sck' },
    { kind: 'resistor', id: `sd_mosi_${instance.instanceId}`, nodeA: pinNetMap.mosi, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'mosi' },
  ],
  getLiveReading: (runtime, props) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc >= 4.2 ? `${props.cardInserted ? 'SD READY' : 'NO CARD'} • ${vcc.toFixed(1)}V` : 'Unpowered',
      status: vcc > 5.5 ? 'danger' : 'normal',
    };
  },
  renderSvg: ({ instance, isRunning, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const active = isRunning && vcc >= 4.2 && Boolean(instance.props.cardInserted);
    const labels = ['CS', 'SCK', 'MOSI', 'MISO', 'VCC', 'GND'];
    return (
      <g>
        <rect x={8} y={10} width={118} height={90} rx={4} fill="#172554" stroke="#0b0e14" strokeWidth={2.4} />
        {[[14, 16], [120, 16], [14, 94], [120, 94]].map(([mx, my], i) => (
          <circle key={i} cx={mx} cy={my} r={3} fill="#d97706" stroke="#0b0e14" strokeWidth={1.1} />
        ))}
        {/* Stamped Brushed Steel Push-Push MicroSD Cage */}
        <rect x={30} y={4} width={74} height={46} rx={2} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={2} />
        {instance.props.cardInserted && (
          <rect x={42} y={0} width={50} height={10} rx={1.5} fill="#181b20" stroke="#0b0e14" strokeWidth={1.4} />
        )}
        <text x={67} y={31} textAnchor="middle" fill="#1e293b" fontSize={7.5} fontWeight={900} fontFamily="JetBrains Mono, monospace">microSD</text>
        {/* AMS1117 & 74LVC125A chips */}
        <rect x={24} y={58} width={22} height={16} rx={1.5} fill="#181b20" stroke="#0b0e14" strokeWidth={1.4} />
        <rect x={68} y={56} width={36} height={16} rx={1.5} fill="#181b20" stroke="#0b0e14" strokeWidth={1.4} />
        <circle cx={56} cy={66} r={3.2} fill={active ? '#22c55e' : '#334155'} stroke="#0b0e14" strokeWidth={1} />
        {labels.map((lbl, i) => (
          <text key={lbl} x={22 + i * 18} y={96} textAnchor="middle" fill={lbl === 'VCC' ? '#fb923c' : lbl === 'GND' ? '#2dd4bf' : '#e2e8f0'} fontSize={5.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">{lbl}</text>
        ))}
      </g>
    );
  },
};
