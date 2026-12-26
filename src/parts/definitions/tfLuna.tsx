import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: '+5V Power (3.7V–5.2V)', shortLabel: '5V', type: 'power', maxV: 5.5, optional: false },
    { id: 'rxd', name: 'RXD / SDA (3.3V Logic)', shortLabel: 'RX/SDA', type: 'digital', maxV: 3.6 },
    { id: 'txd', name: 'TXD / SCL (3.3V Logic)', shortLabel: 'TX/SCL', type: 'output', maxV: 3.6 },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'cfg', name: 'CFG (GND = I2C mode)', shortLabel: 'CFG', type: 'digital' },
    { id: 'io', name: 'IO Threshold Switch', shortLabel: 'IO', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 16, pitch: 20 }
);

export const tfLunaPart: PartDefinition<{ distanceM: number }> = {
  id: 'tf-luna',
  name: 'Benewake TF-Luna 8m LiDAR',
  category: 'input',
  subcategory: 'Motion, Mag & Distance',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.waveshare.com/w/upload/a/a3/TF-Luna_Datasheet.pdf',
  description: 'Single-point 850nm ToF solid-state LiDAR (`0.2m–8.0m`, 5V power / 3.3V UART & I2C).',
  pinoutNote: 'Datasheet Ref: Benewake TF-Luna 6-pin JST (5V, RXD/SDA, TXD/SCL, GND, CFG, IO). UART/I2C lines are 3.3V!',
  tags: ['tf-luna', 'benewake', 'lidar', 'laser', '8m', 'tof'],
  width: 138,
  height: 92,
  defaultProps: { distanceM: 2.4 },
  propertySchema: [{ key: 'distanceM', label: 'Target Range (m)', type: 'number', min: 0.2, max: 8.0, step: 0.1 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Benewake TF-Luna 8m ToF LiDAR Rangefinder', partNumber: 'TF-LUNA', valueLabel: '0.2–8m • UART/I2C', category: 'Sensors', approxCostUsd: 24.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, analogPin: 'io', ratio: Number(instance.props.distanceM ?? 2.4) / 8, loadOhms: 70 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'TF-Luna LiDAR', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.7, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vcc ?? 0) > 3.6 ? `${props.distanceM}m LiDAR` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={138} height={92} title="TF-LUNA" subtitle={`${instance.props.distanceM} m LiDAR`} pcbColor="#111827" chipShape="lens" isRunning={isRunning} />,
};
