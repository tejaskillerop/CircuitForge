import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'sda', name: 'SDA (I2C Data)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL (I2C Clock)', shortLabel: 'SCL', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 22, pitch: 22 }
);

export const nfcPn532Part: PartDefinition = {
  id: 'nfc-pn532',
  name: 'PN532 NFC Reader (I2C)',
  category: 'ic',
  description: '13.56 MHz NFC/RFID reader/writer supporting phone tap & peer-to-peer over I2C.',
  pinoutNote: 'Elechouse PN532 V3 4-pin I2C header: VCC, GND, SDA, SCL. Simplified model.',
  tags: ['nfc', 'pn532', 'rfid', '13.56mhz', 'i2c', 'wireless'],
  width: 112,
  height: 96,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'PN532 NFC / RFID V3 Module',
    partNumber: 'PN532-V3',
    valueLabel: '13.56MHz NFC I2C',
    category: 'Communication',
    approxCostUsd: 4.8,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `pn532_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 120, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: () => ({ label: 'NFC PN532 (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={112} height={96} title="PN532" subtitle="NFC I2C" accent="#ef4444" bodyFill="#3b161e" hasUsb={false} isRunning={isRunning} />
  ),
};
