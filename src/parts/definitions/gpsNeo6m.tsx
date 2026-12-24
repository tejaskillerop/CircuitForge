import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

export interface GpsProps extends Record<string, unknown> {
  satellites: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'rx', name: 'RX (UART In, 3.3V)', shortLabel: 'RX', type: 'digital', maxV: 3.6 },
    { id: 'tx', name: 'TX (NMEA Out, 3.3V)', shortLabel: 'TX', type: 'output' },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 20, pitch: 22 }
);

export const gpsNeo6mPart: PartDefinition<GpsProps> = {
  id: 'gps-neo6m',
  name: 'NEO-6M GPS Receiver',
  category: 'input',
  description: 'u-blox NEO-6M UART NMEA GPS module with ceramic patch antenna (9600 baud).',
  pinoutNote: 'GY-NEO6MV2 4-pin header: VCC (3.3–5V), RX (3.3V logic), TX (3.3V NMEA), GND. Simplified model.',
  tags: ['gps', 'neo-6m', 'ublox', 'nmea', 'uart', 'location', 'sensor'],
  width: 108,
  height: 92,
  defaultProps: { satellites: 7 },
  propertySchema: [{ key: 'satellites', label: 'Locked Satellites', type: 'number', min: 0, max: 14, step: 1 }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'u-blox NEO-6M GPS Module + Ceramic Antenna',
    partNumber: 'GY-NEO6MV2',
    valueLabel: '9600bps UART NMEA',
    category: 'Sensors',
    approxCostUsd: 6.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `gps_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 120, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: (_r, props) => ({ label: `🛰 ${props.satellites ?? 7} Sats`, status: (props.satellites ?? 7) >= 4 ? 'normal' : 'warning' }),
  renderSvg: ({ instance, isRunning }) => (
    <GrittyBoardBody width={108} height={92} title="NEO-6M" subtitle={`🛰 ${String(instance.props.satellites ?? 7)} SATS`} accent="#38bdf8" bodyFill="#172542" hasUsb={false} isRunning={isRunning} />
  ),
};
