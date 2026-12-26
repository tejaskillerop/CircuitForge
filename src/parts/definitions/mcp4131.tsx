import { MnaElement, PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'cs', name: 'CS SPI Chip Select (Pin 1)', shortLabel: 'CS', type: 'digital' },
    { id: 'sck', name: 'SCK SPI Clock (Pin 2)', shortLabel: 'SCK', type: 'digital' },
    { id: 'sdi_sdo', name: 'SDI/SDO Bidirectional Data (Pin 3)', shortLabel: 'DIO', type: 'digital' },
    { id: 'vss', name: 'VSS Ground 0V (Pin 4)', shortLabel: 'VSS', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'p0b', name: 'P0B Potentiometer Terminal B (Pin 5)', shortLabel: 'P0B', type: 'passive', optional: false },
    { id: 'p0w', name: 'P0W Potentiometer Wiper (Pin 6)', shortLabel: 'P0W', type: 'passive', optional: false },
    { id: 'p0a', name: 'P0A Potentiometer Terminal A (Pin 7)', shortLabel: 'P0A', type: 'passive', optional: false },
    { id: 'vdd', name: 'VDD Supply 1.8V–5.5V (Pin 8)', shortLabel: 'VDD', type: 'power', maxV: 5.5, optional: false },
  ] as SimplePinSpec[],
  84,
  18,
  16
);

export const mcp4131Part: PartDefinition<{ rTotalOhms: number; tapStep: number }> = {
  id: 'mcp4131',
  name: 'MCP4131 7-Bit SPI Digital Potentiometer',
  category: 'ic',
  subcategory: 'ADC & DAC',
  modelQuality: 'full',
  datasheetUrl: 'https://ww1.microchip.com/downloads/en/DeviceDoc/22060b.pdf',
  description: 'Microchip 129-tap (7-bit) SPI digital potentiometer with real resistor divider wiper solved in MNA (DIP-8).',
  pinoutNote: 'Datasheet Ref: Microchip MCP4131 PDIP-8 pins 1..8 (CS, SCK, SDI/SDO, VSS, P0B, P0W, P0A, VDD).',
  tags: ['mcp4131', 'digital-pot', 'potentiometer', 'spi', 'rheostat', 'dip8'],
  width: 84,
  height: 84,
  defaultProps: { rTotalOhms: 10000, tapStep: 64 },
  propertySchema: [
    { key: 'rTotalOhms', label: 'End-to-End Resistance (Ω)', type: 'number', min: 5000, max: 100000, step: 5000 },
    { key: 'tapStep', label: 'Wiper Step (0–128)', type: 'number', min: 0, max: 128, step: 1 },
  ],
  pins: PINS,
  bomSpec: (p) => ({ partName: 'MCP4131 SPI Digital Potentiometer', partNumber: 'MCP4131-103E/P', valueLabel: `${Math.round((p?.rTotalOhms ?? 10000) / 1000)}kΩ DIP-8`, category: 'ICs & Logic', approxCostUsd: 1.25 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const rTotal = Math.max(100, Number(instance.props.rTotalOhms ?? 10000));
    const step = Math.max(0, Math.min(128, Number(instance.props.tapStep ?? 64)));
    const ratio = step / 128;
    const rTop = Math.max(75, rTotal * (1 - ratio));
    const rBot = Math.max(75, rTotal * ratio);
    const out: MnaElement[] = [
      { kind: 'resistor', id: `mcp4131_q_${instance.instanceId}`, nodeA: pinNetMap.vdd, nodeB: pinNetMap.vss, resistance: 12000, pinAId: 'vdd', pinBId: 'vss' },
    ];
    if (pinNetMap.p0a && pinNetMap.p0w) {
      out.push({ kind: 'resistor', id: `mcp4131_rt_${instance.instanceId}`, nodeA: pinNetMap.p0a, nodeB: pinNetMap.p0w, resistance: rTop, pinAId: 'p0a', pinBId: 'p0w' });
    }
    if (pinNetMap.p0w && pinNetMap.p0b) {
      out.push({ kind: 'resistor', id: `mcp4131_rb_${instance.instanceId}`, nodeA: pinNetMap.p0w, nodeB: pinNetMap.p0b, resistance: rBot, pinAId: 'p0w', pinBId: 'p0b' });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MCP4131', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vdd', gndPin: 'vss', minV: 1.8, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: `Tap ${props.tapStep ?? 64}/128 • W ${(runtime.pinVoltages.p0w ?? 0).toFixed(2)}V` }),
  renderSvg: (_ctx) => <GrittyDipIcBody width={84} height={84} title="MCP4131" subtitle="DIGIPOT" accent="#fb923c" />,
};
