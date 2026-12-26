import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC Power (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'rx', name: 'RX UART UBX Input (3.3V)', shortLabel: 'RX', type: 'digital', maxV: 3.6 },
    { id: 'tx', name: 'TX UART NMEA Output (3.3V)', shortLabel: 'TX', type: 'output', maxV: 3.6 },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'pps', name: 'PPS 1Hz Time Pulse Output', shortLabel: 'PPS', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 20, pitch: 20 }
);

export const neoM8nGpsPart: PartDefinition = {
  id: 'neo-m8n-gps',
  name: 'u-blox NEO-M8N GNSS / GPS Module',
  category: 'input',
  subcategory: 'Position & Navigation',
  modelQuality: 'simplified',
  datasheetUrl: 'https://content.u-blox.com/sites/default/files/NEO-M8-FW3_DataSheet_UBX-15031086.pdf',
  description: 'Multi-constellation GPS/GLONASS/Galileo receiver module with 1Hz PPS output (GY-GPSV3).',
  pinoutNote: 'Datasheet Ref: GY-GPSV3 NEO-M8N (VCC, RX, TX, GND, PPS). NMEA stream simplified.',
  tags: ['neo-m8n', 'gps', 'gnss', 'glonass', 'ublox', 'pps', 'drone'],
  width: 124,
  height: 90,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'u-blox NEO-M8N GPS + Compass Module', partNumber: 'GY-GPSV3-M8N', valueLabel: '3.3–5V • GPS/GLONASS', category: 'Sensors', approxCostUsd: 16.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `m8n_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 110, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'NEO-M8N GPS', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.3, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.vcc ?? 0) >= 3.3 ? '3D Fix (12 Sats)' : 'No Fix' }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={124} height={90} title="NEO-M8N" subtitle="GNSS 10Hz" pcbColor="#1d4ed8" chipLabel="PATCH" hasAntenna isRunning={isRunning} />
  ),
};
