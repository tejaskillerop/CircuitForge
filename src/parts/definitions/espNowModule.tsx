import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: ESP-NOW 2.4GHz Wireless Peer-to-Peer UART Bridge (3.3V Logic)
 */
const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V Power)', shortLabel: 'VCC', type: 'power', maxV: 3.6, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'tx', name: 'TX (UART Out 3.3V)', shortLabel: 'TX', type: 'digital', maxV: 3.6 },
    { id: 'rx', name: 'RX (UART In 3.3V)', shortLabel: 'RX', type: 'digital', maxV: 3.6 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 18, pitch: 20 }
);

export const espNowModulePart: PartDefinition<{ peerChannel: number }> = {
  id: 'esp-now-module',
  name: 'ESP-NOW Transceiver',
  category: 'ic',
  description: '2.4 GHz peer-to-peer connectionless wireless UART bridge module based on Espressif ESP-NOW protocol (3.3V strictly).',
  pinoutNote:
    'Datasheet Ref: 4-pin UART-to-ESP-NOW wireless breakout (VCC 3.3V, GND, TX, RX). Strictly 3.3V power & logic (draw spikes ~240 mA). Simplified wireless packet bridge model.',
  tags: ['esp-now', 'espnow', 'wireless', '2.4ghz', 'uart', 'esp32', 'radio'],
  width: 96,
  height: 96,
  defaultProps: { peerChannel: 1 },
  propertySchema: [
    { key: 'peerChannel', label: 'Wi-Fi Channel (1–13)', type: 'number', min: 1, max: 13, step: 1 },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: 'ESP-NOW 2.4GHz UART Wireless Module',
    partNumber: 'ESPNOW-UART-3V3',
    valueLabel: '3.3V / 250B Packet Bridge',
    category: 'Storage & Communication',
    approxCostUsd: 3.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `enow_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 45, pinAId: 'vcc', pinBId: 'gnd' },
    { kind: 'resistor', id: `enow_rx_${instance.instanceId}`, nodeA: pinNetMap.rx, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'rx' },
  ],
  getLiveReading: (runtime, props) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc >= 3.0 ? `ESP-NOW CH${props.peerChannel} (${vcc.toFixed(1)}V)` : 'Unpowered',
      status: vcc > 3.6 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if (vcc > 3.6) {
        return [
          {
            id: `enow_ov_${instance.instanceId}`,
            severity: 'error',
            title: 'ESP-NOW Module Over-Voltage!',
            message: `VCC is at ${vcc.toFixed(2)}V — ESP-NOW transceivers require strictly 3.3V.`,
            fixHint: 'Power from a 3.3V LDO (AMS1117-3.3), never 5V!',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
            wireIds: [],
          },
        ];
      }
      return [];
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const on = isRunning && vcc >= 3.0 && vcc <= 3.6;
    return (
      <g>
        <rect x={8} y={8} width={80} height={80} rx={5} fill="#181b20" stroke="#0b0e14" strokeWidth={2.4} />
        {/* Top Meander Gold PCB Trace Antenna */}
        <path d="M 22 20 L 22 14 L 30 14 L 30 20 L 38 20 L 38 14 L 46 14 L 46 20 L 54 20 L 54 14 L 66 14" fill="none" stroke="#eab308" strokeWidth={2.2} />
        {/* RF Shield Can */}
        <rect x={22} y={26} width={52} height={42} rx={3} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1.8} />
        <text x={48} y={44} textAnchor="middle" fill="#1e293b" fontSize={6.8} fontWeight={900} fontFamily="JetBrains Mono, monospace">ESP-NOW</text>
        <text x={48} y={54} textAnchor="middle" fill="#475569" fontSize={5.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">CH {instance.props.peerChannel}</text>
        <circle cx={66} cy={34} r={2.8} fill={on ? '#38bdf8' : '#334155'} stroke="#0b0e14" strokeWidth={0.9} />
        <text x={48} y={82} textAnchor="middle" fill="#fb923c" fontSize={5.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">VCC GND TX RX</text>
      </g>
    );
  },
};
