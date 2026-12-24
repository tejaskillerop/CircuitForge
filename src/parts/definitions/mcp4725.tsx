import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

export interface Mcp4725Props extends Record<string, unknown> {
  dacVoltage: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (2.7V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C Clock)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C Data)', shortLabel: 'SDA', type: 'digital' },
    { id: 'out', name: 'OUT (Analog DAC Out)', shortLabel: 'OUT', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 82, startOffset: 18, pitch: 20 }
);

export const mcp4725Part: PartDefinition<Mcp4725Props> = {
  id: 'mcp4725',
  name: 'MCP4725 12-Bit I2C DAC',
  category: 'ic',
  description: 'Single-channel 12-bit I2C DAC breakout generating true analog voltage (0–VCC).',
  pinoutNote: '5-pin MCP4725 breakout: VCC, GND, SCL, SDA, OUT. Simplified model.',
  tags: ['mcp4725', 'dac', '12-bit', 'i2c', 'analog'],
  width: 118,
  height: 82,
  defaultProps: { dacVoltage: 2.5 },
  propertySchema: [{ key: 'dacVoltage', label: 'Simulated DAC Output', type: 'number', unit: 'V', min: 0, max: 5, step: 0.1 }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'MCP4725 12-Bit I2C DAC Module',
    partNumber: 'MCP4725-MOD',
    valueLabel: '12-Bit I2C DAC',
    category: 'ICs & Logic',
    approxCostUsd: 2.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'voltage_source', id: `dac_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: Number(instance.props.dacVoltage ?? 2.5), seriesResistance: 100, posPinId: 'out' },
  ],
  getLiveReading: (_r, props) => ({ label: `DAC ${(props.dacVoltage ?? 2.5).toFixed(2)}V`, status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={118} height={82} title="MCP4725" subtitle="12B DAC" accent="#facc15" bodyFill="#3b161e" hasUsb={false} isRunning={isRunning} />
  ),
};
