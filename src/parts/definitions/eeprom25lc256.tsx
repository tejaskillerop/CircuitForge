import { PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'cs', name: 'CS SPI Chip Select (Pin 1)', shortLabel: 'CS', type: 'digital' },
    { id: 'so', name: 'SO SPI Data Output / MISO (Pin 2)', shortLabel: 'SO', type: 'output' },
    { id: 'wp', name: 'WP Write Protect (Pin 3)', shortLabel: 'WP', type: 'digital' },
    { id: 'vss', name: 'VSS Ground 0V (Pin 4)', shortLabel: 'VSS', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'si', name: 'SI SPI Data Input / MOSI (Pin 5)', shortLabel: 'SI', type: 'digital' },
    { id: 'sck', name: 'SCK SPI Serial Clock (Pin 6)', shortLabel: 'SCK', type: 'digital' },
    { id: 'hold', name: 'HOLD Suspend Transfer (Pin 7)', shortLabel: 'HLD', type: 'digital' },
    { id: 'vcc', name: 'VCC Supply 2.5V–5.5V (Pin 8)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
  ] as SimplePinSpec[],
  84,
  18,
  16
);

export const eeprom25lc256Part: PartDefinition = {
  id: 'eeprom-25lc256',
  name: '25LC256 256Kbit SPI EEPROM',
  category: 'ic',
  subcategory: 'RTC & Memory',
  modelQuality: 'simplified',
  datasheetUrl: 'https://ww1.microchip.com/downloads/en/DeviceDoc/21822G.pdf',
  description: 'Microchip 32KB (256Kbit) SPI serial EEPROM non-volatile memory IC (DIP-8, simplified).',
  pinoutNote: 'Datasheet Ref: Microchip 25LC256 PDIP-8 pins 1..8 (CS, SO, WP, VSS, SI, SCK, HOLD, VCC).',
  tags: ['25lc256', 'eeprom', 'spi', 'memory', '32kb', 'microchip'],
  width: 84,
  height: 84,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: '25LC256-I/P 256Kbit SPI EEPROM', partNumber: '25LC256-I/P', valueLabel: '32KB SPI DIP-8', category: 'ICs & Logic', approxCostUsd: 1.4 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `25lc256_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.vss, resistance: 4500, pinAId: 'vcc', pinBId: 'vss' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: '25LC256', instanceId: instance.instanceId, pinNetMap, runtime, gndPin: 'vss', minV: 2.5, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: `VCC ${(runtime.pinVoltages.vcc ?? 0).toFixed(1)}V • 32KB SPI` }),
  renderSvg: () => <GrittyDipIcBody width={84} height={84} title="25LC256" subtitle="256K SPI" />,
};
