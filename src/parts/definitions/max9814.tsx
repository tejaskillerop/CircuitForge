import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vdd', name: 'VDD Supply (2.7V–5.5V)', shortLabel: 'VDD', type: 'power', maxV: 5.5, optional: false },
    { id: 'gain', name: 'GAIN Max Gain Select (40/50/60dB)', shortLabel: 'GN', type: 'digital' },
    { id: 'out', name: 'OUT Audio Signal (~1.25V Bias)', shortLabel: 'OUT', type: 'analog' },
    { id: 'ar', name: 'AR Attack/Release Ratio', shortLabel: 'AR', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 20, pitch: 20 }
);

export const max9814Part: PartDefinition<{ soundDb: number }> = {
  id: 'max9814',
  name: 'MAX9814 AGC Microphone Amplifier',
  category: 'input',
  subcategory: 'Audio & Acoustic',
  modelQuality: 'full',
  datasheetUrl: 'https://www.analog.com/media/en/technical-documentation/data-sheets/MAX9814.pdf',
  description: 'Electret microphone amplifier with Automatic Gain Control (40–60dB) and 1.25V DC bias.',
  pinoutNote: 'Datasheet Ref: Adafruit MAX9814 (GND, VDD, GAIN, OUT, AR).',
  tags: ['max9814', 'microphone', 'agc', 'audio', 'sound', 'analog'],
  width: 120,
  height: 90,
  defaultProps: { soundDb: 62 },
  propertySchema: [{ key: 'soundDb', label: 'Sound Level (dB SPL)', type: 'number', min: 30, max: 110, step: 1 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'MAX9814 AGC Electret Mic Amp', partNumber: 'ADA-1713', valueLabel: '2.7–5.5V • 60dB AGC', category: 'Sensors', approxCostUsd: 6.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const db = Number(instance.props.soundDb ?? 62);
    const ratio = 0.25 + ((db - 30) / 80) * 0.45;
    return buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vdd', analogPin: 'out', ratio, vRef: 2.25, loadOhms: 1500 });
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MAX9814', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vdd', minV: 2.7, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: `${props.soundDb ?? 62} dB • ${(runtime.pinVoltages.out ?? 0).toFixed(2)}V` }),
  renderSvg: ({ isRunning, instance }) => (
    <IllustratedModuleBody width={120} height={90} title="MAX9814" subtitle={`${instance.props.soundDb ?? 62} dB SPL`} pcbColor="#1e3a8a" chipLabel="MIC" chipShape="can" isRunning={isRunning} />
  ),
};
