import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = [
  ...buildSingleRowPins(
    [
      { id: 'vin', name: 'VIN Supply (2.7V–5.5V)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
      { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
      { id: 'sd', name: 'SD Shutdown / Channel Mix', shortLabel: 'SD', type: 'digital' },
      { id: 'gain', name: 'GAIN Gain Select (3–15dB)', shortLabel: 'GN', type: 'digital' },
      { id: 'din', name: 'DIN I2S Serial Data In', shortLabel: 'DIN', type: 'digital' },
      { id: 'bclk', name: 'BCLK I2S Bit Clock', shortLabel: 'BCK', type: 'digital' },
      { id: 'lrc', name: 'LRC Left/Right Word Clock', shortLabel: 'LRC', type: 'digital' },
    ] as SimplePinSpec[],
    { side: 'bottom', fixedCoord: 94, startOffset: 16, pitch: 18 }
  ),
  ...buildSingleRowPins(
    [
      { id: 'spk_pos', name: 'SPK+ Class-D BTL Speaker +', shortLabel: 'SP+', type: 'output' },
      { id: 'spk_neg', name: 'SPK- Class-D BTL Speaker -', shortLabel: 'SP-', type: 'output' },
    ] as SimplePinSpec[],
    { side: 'top', fixedCoord: 0, startOffset: 54, pitch: 32 }
  ),
];

export const ampMax98357aPart: PartDefinition = {
  id: 'amp-max98357a',
  name: 'MAX98357A I2S 3.2W Class-D Amp',
  category: 'output',
  subcategory: 'Audio & Displays',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.analog.com/media/en/technical-documentation/data-sheets/MAX98357A-MAX98357B.pdf',
  description: 'Digital I2S PCM input 3.2W mono Class-D audio amplifier breakout for ESP32 / Raspberry Pi (simplified).',
  pinoutNote: 'Datasheet Ref: Adafruit MAX98357A (VIN, GND, SD, GAIN, DIN, BCLK, LRC bottom; SPK+/- top).',
  tags: ['max98357a', 'i2s', 'audio', 'amp', 'esp32', 'speaker', 'class-d'],
  width: 140,
  height: 94,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'MAX98357A I2S 3.2W Mono Amp', partNumber: 'ADA-3006', valueLabel: 'I2S PCM • 3.2W 4Ω', category: 'Audio', approxCostUsd: 5.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `max98357_q_${instance.instanceId}`, nodeA: pinNetMap.vin, nodeB: pinNetMap.gnd, resistance: 850, pinAId: 'vin', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MAX98357A', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 2.7, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: `VIN ${(runtime.pinVoltages.vin ?? 0).toFixed(1)}V • I2S Amp` }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={140} height={94} title="MAX98357" subtitle="I2S 3.2W Amp" pcbColor="#1e3a8a" chipLabel="98357A" hasScrewTerminal isRunning={isRunning} />
  ),
};
