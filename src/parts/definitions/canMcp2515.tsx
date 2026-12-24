import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'VCC', name: 'VCC (+5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
  { id: 'GND', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'CS', name: 'CS (SPI Select)', shortLabel: 'CS', type: 'digital' },
  { id: 'SO', name: 'SO (SPI MISO)', shortLabel: 'SO', type: 'output' },
  { id: 'SI', name: 'SI (SPI MOSI)', shortLabel: 'SI', type: 'digital' },
  { id: 'SCK', name: 'SCK (SPI Clock)', shortLabel: 'SCK', type: 'digital' },
  { id: 'INT', name: 'INT! Interrupt', shortLabel: 'INT', type: 'output' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'CANH', name: 'CANH (CAN Bus High)', shortLabel: 'CANH', type: 'passive' },
  { id: 'CANL', name: 'CANL (CAN Bus Low)', shortLabel: 'CANL', type: 'passive' },
];

const WIDTH = 148;
const HEIGHT = 166;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 17, 5.5, 50);

export const canMcp2515Part: PartDefinition = {
  id: 'can-mcp2515',
  name: 'MCP2515 CAN Bus Module',
  category: 'ic',
  description: 'SPI-to-CAN controller + TJA1050 transceiver module (1 Mbps automotive/robotics bus).',
  pinoutNote: 'MCP2515 + TJA1050 9-pin module: 7-pin SPI header (VCC, GND, CS, SO, SI, SCK, INT) + CANH/CANL terminal. Simplified model.',
  tags: ['can', 'canbus', 'mcp2515', 'tja1050', 'automotive', 'spi'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'MCP2515 CAN Bus Shield Module (TJA1050)',
    partNumber: 'MCP2515-CAN',
    valueLabel: '5V SPI / 1Mbps CAN',
    category: 'Communication',
    approxCostUsd: 2.8,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `can_term_${instance.instanceId}`, nodeA: pinNetMap.CANH, nodeB: pinNetMap.CANL, resistance: 120, pinAId: 'CANH', pinBId: 'CANL' },
  ],
  getLiveReading: () => ({ label: 'CAN 1Mbps (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={WIDTH} height={HEIGHT} title="MCP2515" subtitle="CAN BUS 120Ω" accent="#38bdf8" bodyFill="#172542" icLabel="2515" hasUsb={false} isRunning={isRunning} />
  ),
};
