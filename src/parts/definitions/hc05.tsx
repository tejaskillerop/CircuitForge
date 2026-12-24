import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface Hc05Props extends Record<string, unknown> {
  paired: boolean;
}

export const hc05Part: PartDefinition<Hc05Props> = {
  id: 'hc-05',
  name: 'HC-05 Bluetooth',
  category: 'ic',
  description: '6-pin JY-MCU Bluetooth SPP UART transceiver module (VCC 3.6–6V, strictly 3.3V TXD/RXD UART logic).',
  pinoutNote:
    'Standard 6-pin HC-05 breakout header (left-to-right): EN/KEY, VCC (3.6V–6V onboard LDO), GND, TXD (3.3V), RXD (3.3V), STATE. WARNING: RXD is 3.3V logic ONLY — step down 5V Arduino TX signals with a 1kΩ/2kΩ voltage divider. Simplified behavioral radio model.',
  tags: ['hc-05', 'bluetooth', 'uart', 'wireless', 'spp', '3.3v'],
  width: 110,
  height: 120,
  defaultProps: { paired: true },
  propertySchema: [
    { key: 'paired', label: 'Bluetooth Paired (Link Active)', type: 'boolean' },
  ],
  pins: [
    { id: 'en', name: 'Pin 1: EN / KEY (AT Mode)', shortLabel: 'EN', x: 15, y: 120, side: 'bottom', electricalType: 'digital', maxVoltage: 3.6, optional: true },
    { id: 'vcc', name: 'Pin 2: VCC (3.6V–6.0V)', shortLabel: 'VCC', x: 31, y: 120, side: 'bottom', electricalType: 'power', maxVoltage: 6.0 },
    { id: 'gnd', name: 'Pin 3: GND (0V)', shortLabel: 'GND', x: 47, y: 120, side: 'bottom', electricalType: 'ground' },
    { id: 'txd', name: 'Pin 4: TXD (3.3V Out)', shortLabel: 'TXD', x: 63, y: 120, side: 'bottom', electricalType: 'output', maxVoltage: 3.6, optional: true },
    { id: 'rxd', name: 'Pin 5: RXD (3.3V Logic In)', shortLabel: 'RXD', x: 79, y: 120, side: 'bottom', electricalType: 'digital', maxVoltage: 3.6, optional: true },
    { id: 'state', name: 'Pin 6: STATE (HIGH when paired)', shortLabel: 'STT', x: 95, y: 120, side: 'bottom', electricalType: 'output', maxVoltage: 3.6, optional: true },
  ],
  bomSpec: () => ({
    partName: 'HC-05 Bluetooth SPP Module (6-Pin)',
    partNumber: 'HC-05-ZS040',
    valueLabel: '3.6–6V VCC / 3.3V UART',
    category: 'Drivers & ICs',
    approxCostUsd: 4.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `hc05_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 165, pinAId: 'vcc', pinBId: 'gnd' },
      { kind: 'resistor', id: `hc05_en_${instance.instanceId}`, nodeA: pinNetMap.en, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'en' },
      { kind: 'resistor', id: `hc05_rxd_${instance.instanceId}`, nodeA: pinNetMap.rxd, nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: 'rxd' },
    ];
    if (vcc >= 3.4 && vcc <= 6.2) {
      elements.push(
        { kind: 'voltage_source', id: `hc05_txd_${instance.instanceId}`, posNode: pinNetMap.txd, negNode: pinNetMap.gnd, voltage: 3.3, seriesResistance: 100, posPinId: 'txd' },
        { kind: 'voltage_source', id: `hc05_st_${instance.instanceId}`, posNode: pinNetMap.state, negNode: pinNetMap.gnd, voltage: instance.props.paired ? 3.3 : 0, seriesResistance: 100, posPinId: 'state' }
      );
    }
    return elements;
  },
  getLiveReading: (runtime, props) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc >= 3.4 ? (props.paired ? 'PAIRED (BT SPP)' : 'ADVERTISING') : `Unpowered (${formatVoltage(vcc)})`,
      status: (runtime.pinVoltages.rxd ?? 0) > 3.8 || vcc > 6.0 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const rxdV = (runtime.pinVoltages.rxd ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      const vccV = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
      if (rxdV > 3.8) {
        diagnostics.push({
          id: `hc05_rxd_5v_${instance.instanceId}`,
          severity: 'error',
          title: '5V Signal on HC-05 3.3V RXD Pin!',
          message: `HC-05 RXD sees ${formatVoltage(rxdV)}, which can damage the 3.3V Bluetooth UART input.`,
          fixHint: 'Use a 1kΩ + 2kΩ voltage divider from a 5V TX pin down to 3.3V RXD.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'rxd' }],
          wireIds: [],
        });
      }
      if (vccV > 6.0) {
        diagnostics.push({
          id: `hc05_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'HC-05 Over-Voltage!',
          message: `VCC (${formatVoltage(vccV)}) exceeds the 6.0V max of the onboard LDO.`,
          fixHint: 'Power VCC from 5V.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vcc' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const active = isRunning && vcc >= 3.4;
    const labels = ['EN', 'VCC', 'GND', 'TXD', 'RXD', 'STT'];
    return (
      <g>
        {labels.map((lbl, i) => {
          const x = 15 + i * 16;
          return (
            <g key={lbl}>
              <line x1={x} y1="96" x2={x} y2="120" stroke="#fbbf24" strokeWidth="2.4" strokeLinecap="round" />
              <text x={x} y="109" textAnchor="middle" fill={lbl === 'GND' ? '#2dd4bf' : lbl === 'VCC' ? '#fb923c' : '#cbd5e1'} fontSize="5.4" fontFamily="JetBrains Mono, monospace">
                {lbl}
              </text>
            </g>
          );
        })}
        <rect x="6" y="4" width="98" height="94" rx="8" fill="#1d4ed8" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
        {/* CSR BC417 Sub-PCB */}
        <rect x="16" y="14" width="78" height="60" rx="5" fill="#065f46" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
        <path d="M 28 24 L 40 24 L 40 30 L 52 30 L 52 24 L 64 24" fill="none" stroke="#fbbf24" strokeWidth="1.8" />
        <circle cx="80" cy="24" r="3.5" fill={active ? (instance.props.paired ? '#ef4444' : '#f59e0b') : '#450a0a'} />
        <text x="55" y="55" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">HC-05</text>
        <text x="55" y="67" textAnchor="middle" fill="#bae6fd" fontSize="6" fontFamily="JetBrains Mono, monospace">BT SPP 3.3V</text>
      </g>
    );
  },
};
