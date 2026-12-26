import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC Supply (2.4V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'out', name: 'OUT Audio Signal (VCC/2 Bias)', shortLabel: 'OUT', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 28, pitch: 24 }
);

export const max4466Part: PartDefinition<{ soundDb: number }> = {
  id: 'max4466',
  name: 'MAX4466 Electret Microphone Preamp',
  category: 'input',
  subcategory: 'Audio & Acoustic',
  modelQuality: 'full',
  datasheetUrl: 'https://www.analog.com/media/en/technical-documentation/data-sheets/MAX4465-MAX4469.pdf',
  description: 'Adjustable-gain (25x–125x) micropower electret microphone preamplifier.',
  pinoutNote: 'Datasheet Ref: Adafruit MAX4466 Breakout (VCC, GND, OUT). Quiet DC bias sits at VCC/2.',
  tags: ['max4466', 'microphone', 'audio', 'preamp', 'sound'],
  width: 104,
  height: 88,
  defaultProps: { soundDb: 58 },
  propertySchema: [{ key: 'soundDb', label: 'Sound Level (dB SPL)', type: 'number', min: 30, max: 110, step: 1 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'MAX4466 Electret Mic Breakout', partNumber: 'ADA-1063', valueLabel: '2.4–5.5V • 25–125x', category: 'Sensors', approxCostUsd: 5.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const db = Number(instance.props.soundDb ?? 58);
    const ratio = 0.5 + ((db - 70) / 80) * 0.45;
    return buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, analogPin: 'out', ratio, vRef: 3.3, loadOhms: 2800 });
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MAX4466', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.4, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: `${props.soundDb ?? 58} dB • ${(runtime.pinVoltages.out ?? 0).toFixed(2)}V` }),
  renderSvg: ({ isRunning, instance }) => (
    <IllustratedModuleBody width={104} height={88} title="MAX4466" subtitle={`${instance.props.soundDb ?? 58} dB`} pcbColor="#4c1d95" chipLabel="MIC" chipShape="can" isRunning={isRunning} />
  ),
};
