import { Diagnostic, PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

/**
 * Datasheet Reference: Vishay TLHR5400 / Kingbright WP7113 5mm T-1¾ LED
 * - Pins: Pin 1 Anode ('anode', + longer lead), Pin 2 Cathode ('cathode', - flat bezel side)
 * - Typical Vf: Red ~2.0V, Amber ~2.1V, Green ~2.2V, Blue/White ~3.0V; Continuous safe If ≈ 20 mA (max 30 mA)
 */
export interface LedProps extends Record<string, unknown> {
  color: 'red' | 'amber' | 'green' | 'blue' | 'white';
}

export const LED_SPECS: Record<
  LedProps['color'],
  { core: string; glow: string; rim: string; vf: number; maxCurrentMa: number }
> = {
  red: { core: '#e11d48', glow: 'rgba(244, 63, 94, 0.72)', rim: '#fda4af', vf: 2.0, maxCurrentMa: 30 },
  amber: { core: '#f97316', glow: 'rgba(249, 115, 22, 0.72)', rim: '#fdba74', vf: 2.1, maxCurrentMa: 30 },
  green: { core: '#22c55e', glow: 'rgba(34, 197, 94, 0.72)', rim: '#86efac', vf: 2.2, maxCurrentMa: 30 },
  blue: { core: '#3b82f6', glow: 'rgba(59, 130, 246, 0.72)', rim: '#93c5fd', vf: 3.0, maxCurrentMa: 30 },
  white: { core: '#e2e8f0', glow: 'rgba(248, 250, 252, 0.78)', rim: '#f8fafc', vf: 3.0, maxCurrentMa: 30 },
};

export const ledPart: PartDefinition<LedProps> = {
  id: 'led',
  name: 'LED',
  category: 'output',
  description:
    'T-1¾ 5mm light-emitting diode (Red ~2.0V, Blue/White ~3.0V). Safe continuous current is ~20 mA.',
  pinoutNote:
    'Datasheet Ref: 5mm T-1¾ LED (TLHR5400). Longer lead / rounded flange = Anode (+); shorter lead / flat flange notch = Cathode (-).',
  tags: ['light', 'diode', 'output', 'led'],
  model3d: { kind: 'led' },
  width: 66,
  height: 76,
  defaultProps: {
    color: 'red',
  },
  propertySchema: [
    {
      key: 'color',
      label: 'LED Color',
      type: 'select',
      options: [
        { label: 'Red (~2.0V Vf)', value: 'red' },
        { label: 'Amber (~2.1V Vf)', value: 'amber' },
        { label: 'Green (~2.2V Vf)', value: 'green' },
        { label: 'Blue (~3.0V Vf)', value: 'blue' },
        { label: 'White (~3.0V Vf)', value: 'white' },
      ],
    },
  ],
  pins: [
    {
      id: 'anode',
      name: 'Pin 1: Anode (+)',
      shortLabel: '+',
      x: 22,
      y: 76,
      side: 'bottom',
      electricalType: 'passive',
      requiresSeriesResistor: true,
      maxCurrentMa: 30,
    },
    {
      id: 'cathode',
      name: 'Pin 2: Cathode (-)',
      shortLabel: '-',
      x: 44,
      y: 76,
      side: 'bottom',
      electricalType: 'passive',
    },
  ],
  bomSpec: (props) => ({
    partName: `5mm LED (${props.color}, Vf=${LED_SPECS[props.color]?.vf ?? 2.0}V)`,
    partNumber: `LED-5MM-${String(props.color).toUpperCase()}`,
    valueLabel: `${props.color.toUpperCase()} 20mA`,
    category: 'Output',
    approxCostUsd: 0.1,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const spec = LED_SPECS[instance.props.color] ?? LED_SPECS.red;
    return [
      {
        kind: 'diode',
        id: `led_${instance.instanceId}`,
        anodeNode: pinNetMap.anode,
        cathodeNode: pinNetMap.cathode,
        forwardVoltage: spec.vf,
        onResistance: 0.5,
        anodePinId: 'anode',
        cathodePinId: 'cathode',
      },
    ];
  },
  getLiveReading: (runtime) => {
    const forwardAmps = Math.max(0, -(runtime.pinCurrents.anode ?? 0));
    const ma = forwardAmps * 1000;
    const vf = Math.max(0, (runtime.pinVoltages.anode ?? 0) - (runtime.pinVoltages.cathode ?? 0));
    if (ma > 30) {
      return {
        label: `BURNED OUT (${formatCurrent(forwardAmps)})`,
        status: 'danger',
        burnedOut: true,
      };
    }
    if (ma > 22) {
      return {
        label: `${formatCurrent(forwardAmps)} • ${formatVoltage(vf)} (High)`,
        status: 'warning',
      };
    }
    return {
      label: `${formatCurrent(forwardAmps)} • ${formatVoltage(vf)}`,
      status: 'normal',
    };
  },
  checkerRules: [
    ({ instance, connectedPins, pinNetMap, runtime, allParts, netInfo }) => {
      const diagnostics: Diagnostic[] = [];
      const forwardMa = Math.max(0, -(runtime.pinCurrents.anode ?? 0)) * 1000;
      const vDrop = (runtime.pinVoltages.anode ?? 0) - (runtime.pinVoltages.cathode ?? 0);

      if (connectedPins.anode && connectedPins.cathode) {
        const powerSources = allParts.filter(
          (p) => p.partId === 'battery' || p.partId === 'usb-power'
        );
        const directPower = powerSources.some((src) => {
          const srcPosNet = netInfo.pinKeyToNet[`${src.instanceId}:pos`] ?? netInfo.pinKeyToNet[`${src.instanceId}:vcc`];
          const srcNegNet = netInfo.pinKeyToNet[`${src.instanceId}:neg`] ?? netInfo.pinKeyToNet[`${src.instanceId}:gnd`];
          return srcPosNet === pinNetMap.anode && srcNegNet === pinNetMap.cathode;
        });

        if (directPower || forwardMa > 30) {
          diagnostics.push({
            id: `led_no_res_${instance.instanceId}`,
            severity: 'error',
            title: 'Your LED needs a resistor or it will pop!',
            message:
              forwardMa > 30
                ? `Current is ${forwardMa.toFixed(1)} mA — well above a typical LED's 20 mA safe limit, causing it to burn out.`
                : 'This LED is connected straight across a power supply with no current-limiting resistor.',
            fixHint:
              'Insert a 220Ω–330Ω resistor in series with the Anode (+) leg to keep current near 15–21 mA.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'anode' }],
            wireIds: [],
          });
        } else if (forwardMa > 22 && forwardMa <= 30) {
          diagnostics.push({
            id: `led_high_ma_${instance.instanceId}`,
            severity: 'warning',
            title: 'LED Current Slightly High',
            message: `This LED is drawing ${forwardMa.toFixed(1)} mA (ideal continuous current is ~20 mA).`,
            fixHint: 'Increase the series resistor slightly for longer LED life.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'anode' }],
            wireIds: [],
          });
        } else if (vDrop < -0.5) {
          diagnostics.push({
            id: `led_rev_${instance.instanceId}`,
            severity: 'warning',
            title: 'LED Wired Backwards',
            message: `Cathode (-) is at a higher voltage than Anode (+) by ${Math.abs(vDrop).toFixed(2)}V, so no light emits.`,
            fixHint: 'Swap the Anode (+) and Cathode (-) wires or rotate the LED 180°.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [
              { partInstanceId: instance.instanceId, pinId: 'anode' },
              { partInstanceId: instance.instanceId, pinId: 'cathode' },
            ],
            wireIds: [],
          });
        }
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const palette = LED_SPECS[instance.props.color] ?? LED_SPECS.red;
    const forwardMa = Math.max(0, -(runtime.pinCurrents.anode ?? 0)) * 1000;
    const burnedOut = isRunning && forwardMa > palette.maxCurrentMa;
    const brightness = isRunning && !burnedOut ? Math.min(1, forwardMa / 20) : 0;

    return (
      <g>
        {/* Heavy dark outline wire leads */}
        <line x1="22" y1="50" x2="22" y2="76" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
        <line x1="22" y1="50" x2="22" y2="76" stroke="#f97316" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="44" y1="52" x2="44" y2="76" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
        <line x1="44" y1="52" x2="44" y2="76" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />

        {/* Matte slate mounting holder base + corner rivets */}
        <rect x="8" y="42" width="50" height="14" rx="3" fill="#2c3440" stroke="#0b0e14" strokeWidth="2.2" />
        <circle cx="13" cy="49" r="1.8" fill="#64748b" stroke="#0b0e14" strokeWidth="1" />
        <circle cx="53" cy="49" r="1.8" fill="#64748b" stroke="#0b0e14" strokeWidth="1" />

        {/* Flat radial emission halo when powered safely */}
        {brightness > 0.02 && (
          <>
            <circle cx="33" cy="24" r={19 + brightness * 14} fill={palette.glow} opacity={0.22 + brightness * 0.42} />
            <circle cx="33" cy="24" r={12 + brightness * 6} fill={palette.glow} opacity={0.35 + brightness * 0.4} />
          </>
        )}

        {/* Burnout warning halo */}
        {burnedOut && (
          <circle cx="33" cy="24" r="26" fill="none" stroke="#ef4444" strokeWidth="2.6" strokeDasharray="5 3">
            <animate attributeName="opacity" values="1;0.2;1" dur="0.6s" repeatCount="indefinite" />
          </circle>
        )}

        {/* Matte flat-vector 5mm T-1 3/4 Dome */}
        <path
          d="M 18 40 L 18 24 A 15 15 0 0 1 48 24 L 48 40 Z"
          fill={burnedOut ? '#27272a' : brightness > 0.05 ? palette.core : '#3f4856'}
          stroke="#0b0e14"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Flat Cathode Collar with straight right edge */}
        <path
          d="M 14 38 L 49 38 L 49 44 L 14 44 L 14 38 Z"
          fill={burnedOut ? '#3f3f46' : '#475569'}
          stroke="#0b0e14"
          strokeWidth="2"
        />

        {/* Internal Lead Frame / Die Cup OR Burnout Crack + Fault Flag */}
        {burnedOut ? (
          <g>
            <path d="M 27 14 L 35 23 L 29 29 L 38 36" fill="none" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="20" y="1" width="26" height="10" rx="2" fill="#ef4444" stroke="#0b0e14" strokeWidth="1.2" />
            <text x="33" y="8" textAnchor="middle" fill="#ffffff" fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">FAIL</text>
          </g>
        ) : (
          <g>
            {/* Flat vector anvil + post */}
            <path d="M 26 38 L 26 24 L 31 24 L 31 29 L 26 38 Z" fill="#181b20" />
            <path d="M 35 38 L 35 21 L 40 21 L 40 38 Z" fill="#181b20" />
            {brightness > 0.05 && (
              <circle cx="33" cy="24" r={4 + brightness * 3} fill={palette.rim} opacity={0.85} />
            )}
          </g>
        )}

        <text x="15" y="67" fontSize="8" fontWeight="700" fill="#ff7a3d" fontFamily="JetBrains Mono, monospace">+</text>
        <text x="50" y="67" fontSize="8" fontWeight="700" fill="#94a3b8" fontFamily="JetBrains Mono, monospace">-</text>
      </g>
    );
  },
};
