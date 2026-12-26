import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC +5V Supply', shortLabel: '5V', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'sck', name: 'SCK SPI Clock', shortLabel: 'SCK', type: 'digital' },
    { id: 'mosi', name: 'MOSI / SI Audio Stream In', shortLabel: 'SI', type: 'digital' },
    { id: 'miso', name: 'MISO / SO Register Out', shortLabel: 'SO', type: 'output' },
    { id: 'xcs', name: 'XCS Control Chip Select', shortLabel: 'XCS', type: 'digital' },
    { id: 'xdcs', name: 'XDCS Data Chip Select', shortLabel: 'XDS', type: 'digital' },
    { id: 'dreq', name: 'DREQ Buffer Data Request Out', shortLabel: 'DRQ', type: 'output' },
    { id: 'xrst', name: 'XRST Hardware Reset (Active LOW)', shortLabel: 'RST', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 15, pitch: 15 }
);

export const vs1053AudioPart: PartDefinition = {
  id: 'vs1053-audio',
  name: 'VS1053B MP3/OGG SPI Audio Decoder',
  category: 'output',
  subcategory: 'Audio & Displays',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.vlsi.fi/fileadmin/datasheets/vs1053.pdf',
  description: 'VLSI VS1053B SPI MP3/AAC/WMA/MIDI codec module with dual XCS/XDCS chip selects & DREQ handshake (simplified).',
  pinoutNote: 'Datasheet Ref: VS1053B Breakout (VCC, GND, SCK, MOSI, MISO, XCS, XDCS, DREQ, XRST).',
  tags: ['vs1053', 'mp3', 'ogg', 'midi', 'audio', 'codec', 'spi'],
  width: 150,
  height: 92,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'VS1053B MP3/OGG Audio Codec Module', partNumber: 'MOD-VS1053B', valueLabel: '5V SPI + TRS Jack', category: 'Audio', approxCostUsd: 8.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `vs1053_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 180, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'VS1053B', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.vcc ?? 0) >= 4.5 ? 'Codec Ready (DREQ)' : 'Unpowered' }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={150} height={92} title="VS1053B" subtitle="MP3 / MIDI SPI" pcbColor="#b91c1c" chipLabel="VS1053" isRunning={isRunning} />
  ),
};
