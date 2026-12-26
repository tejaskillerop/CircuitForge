import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC +5V Supply', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'po', name: 'PO Analog pH Output (0–5V)', shortLabel: 'PO', type: 'analog' },
    { id: 'do', name: 'DO Threshold Digital Out', shortLabel: 'DO', type: 'output' },
    { id: 'to', name: 'TO Onboard Thermistor Out', shortLabel: 'TO', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 20, pitch: 20 }
);

export const soilPhSensorPart: PartDefinition<{ phValue: number }> = {
  id: 'soil-ph-sensor',
  name: 'PH-4502C Soil & Liquid pH Sensor',
  category: 'input',
  subcategory: 'Water & Environment',
  modelQuality: 'full',
  datasheetUrl: 'https://www.circuits-diy.com/ph-meter-arduino-ph-sensor-bnc-probe/',
  description: 'BNC glass pH probe amplifier module (0.0–14.0 pH range; 2.50V midpoint at pH 7.0 in MNA).',
  pinoutNote: 'Datasheet Ref: PH-4502C (VCC, GND, PO, DO, TO). Neutral pH 7 = ~2.50V.',
  tags: ['ph', 'soil', 'water', 'acidity', 'ph-4502c', 'hydroponics', 'bnc'],
  width: 120,
  height: 92,
  defaultProps: { phValue: 7.0 },
  propertySchema: [{ key: 'phValue', label: 'Solution pH (0.0–14.0)', type: 'number', min: 0, max: 14, step: 0.2 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'PH-4502C Analog pH Probe + Amplifier', partNumber: 'MOD-PH4502C', valueLabel: '0–14 pH • BNC 5V', category: 'Sensors', approxCostUsd: 16.0 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const ph = Math.max(0, Math.min(14, Number(instance.props.phValue ?? 7)));
    const ratio = (14 - ph) / 14;
    return buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, analogPin: 'po', ratio, vRef: 5.0, loadOhms: 480 });
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'PH-4502C', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: `pH ${Number(props.phValue ?? 7).toFixed(1)} • ${(runtime.pinVoltages.po ?? 2.5).toFixed(2)}V` }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={120} height={92} title="PH-4502C" subtitle={`pH ${Number(instance.props.phValue ?? 7).toFixed(1)}`} pcbColor="#b91c1c" chipLabel="BNC pH" chipShape="metal-probe" isRunning={isRunning} />
  ),
};
