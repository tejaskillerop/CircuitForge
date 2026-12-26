import { MnaElement, PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildDualRowPins(
  [
    { id: 'tx_vcc', name: 'TX Red Wire (3.3V–5V Emitter)', shortLabel: 'TX+', type: 'power', maxV: 5.5, optional: false },
    { id: 'tx_gnd', name: 'TX Black Wire (Emitter GND)', shortLabel: 'TX-', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'rx_vcc', name: 'RX Red Wire (3.3V–5V Receiver)', shortLabel: 'RX+', type: 'power', maxV: 5.5, optional: false },
    { id: 'rx_gnd', name: 'RX Black Wire (Receiver GND)', shortLabel: 'RX-', type: 'ground', optional: false },
    { id: 'rx_out', name: 'RX White/Yellow Out (Open-Collector)', shortLabel: 'OUT', type: 'output' },
  ] as SimplePinSpec[],
  132,
  24,
  22
);

export const irBreakBeamPart: PartDefinition<{ beamBroken: boolean }> = {
  id: 'ir-break-beam',
  name: 'IR Break-Beam Emitter & Receiver Pair',
  category: 'input',
  subcategory: 'Optical & Distance',
  modelQuality: 'full',
  datasheetUrl: 'https://learn.adafruit.com/ir-breakbeam-sensors',
  description: '5mm infrared optical beam tripwire sensor (receiver open-collector pulls LOW when beam is blocked!).',
  pinoutNote: 'Datasheet Ref: Adafruit 2168 (TX_VCC, TX_GND; RX_VCC, RX_GND, RX_OUT). Enable INPUT_PULLUP!',
  tags: ['break-beam', 'ir', 'tripwire', 'optical', 'counter', 'gate', 'adafruit'],
  width: 132,
  height: 98,
  defaultProps: { beamBroken: false },
  propertySchema: [{ key: 'beamBroken', label: 'Beam Blocked / Broken', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({ partName: 'IR Break Beam Sensor (5mm Pair)', partNumber: 'ADA-2168', valueLabel: '50cm Optical Tripwire', category: 'Sensors', approxCostUsd: 5.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.tx_vcc && pinNetMap.tx_gnd) out.push({ kind: 'resistor', id: `irbb_tx_${instance.instanceId}`, nodeA: pinNetMap.tx_vcc, nodeB: pinNetMap.tx_gnd, resistance: 220, pinAId: 'tx_vcc', pinBId: 'tx_gnd' });
    if (pinNetMap.rx_vcc && pinNetMap.rx_gnd) out.push({ kind: 'resistor', id: `irbb_rx_${instance.instanceId}`, nodeA: pinNetMap.rx_vcc, nodeB: pinNetMap.rx_gnd, resistance: 1200, pinAId: 'rx_vcc', pinBId: 'rx_gnd' });
    if (pinNetMap.rx_out && pinNetMap.rx_gnd) {
      out.push({ kind: 'voltage_source', id: `irbb_o_${instance.instanceId}`, posNode: pinNetMap.rx_out, negNode: pinNetMap.rx_gnd, voltage: instance.props.beamBroken ? 0.1 : 3.3, seriesResistance: 100, posPinId: 'rx_out', negPinId: 'rx_gnd' });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'IR Break-Beam', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'rx_vcc', gndPin: 'rx_gnd', minV: 3.0, maxV: 5.5 })],
  getLiveReading: (_r, props) => ({ label: props.beamBroken ? 'Beam BROKEN (LOW)' : 'Beam INTACT (HIGH)' }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={132} height={98} title="BREAK BEAM" subtitle={instance.props.beamBroken ? 'BLOCKED' : 'INTACT'} pcbColor="#1f2937" chipLabel="IR TRIP" chipShape="lens" ledColor={instance.props.beamBroken ? '#ef4444' : '#22c55e'} isRunning={isRunning} />
  ),
};
