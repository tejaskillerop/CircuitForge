import {
  Diagnostic,
  MnaElement,
  PartLiveReading,
  PartRuntimeState,
  PinDefinition,
  PinElectricalType,
} from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export interface SimplePinSpec {
  id: string;
  name: string;
  shortLabel?: string;
  type: PinElectricalType;
  maxV?: number;
  maxMa?: number;
  optional?: boolean;
  requiresSeriesResistor?: boolean;
  isInductiveLoad?: boolean;
}

/**
 * Builds left/right dual-row PinDefinitions (e.g. dev boards, DIP ICs).
 */
export function buildDualRowPins(
  left: SimplePinSpec[],
  right: SimplePinSpec[],
  width: number,
  startY: number,
  pitch: number,
  defaultMaxV = 5.5,
  defaultMaxMa = 25
): PinDefinition[] {
  const pins: PinDefinition[] = [];
  left.forEach((p, idx) => {
    pins.push({
      id: p.id,
      name: p.name,
      shortLabel: p.shortLabel ?? p.id,
      x: 0,
      y: startY + idx * pitch,
      side: 'left',
      electricalType: p.type,
      maxVoltage: p.maxV ?? (p.type === 'power' ? defaultMaxV : defaultMaxV),
      maxCurrentMa: p.maxMa ?? (p.type === 'power' ? 500 : defaultMaxMa),
      optional: p.optional ?? true,
      requiresSeriesResistor: p.requiresSeriesResistor,
    });
  });
  right.forEach((p, idx) => {
    pins.push({
      id: p.id,
      name: p.name,
      shortLabel: p.shortLabel ?? p.id,
      x: width,
      y: startY + idx * pitch,
      side: 'right',
      electricalType: p.type,
      maxVoltage: p.maxV ?? defaultMaxV,
      maxCurrentMa: p.maxMa ?? (p.type === 'power' ? 500 : defaultMaxMa),
      optional: p.optional ?? true,
      requiresSeriesResistor: p.requiresSeriesResistor,
    });
  });
  return pins;
}

/**
 * Builds a single-row header along bottom/top/left/right edge.
 */
export function buildSingleRowPins(
  specs: SimplePinSpec[],
  opts: {
    side: 'bottom' | 'top' | 'left' | 'right';
    fixedCoord: number;
    startOffset: number;
    pitch: number;
    defaultMaxV?: number;
    defaultMaxMa?: number;
  }
): PinDefinition[] {
  const {
    side,
    fixedCoord,
    startOffset,
    pitch,
    defaultMaxV = 5.5,
    defaultMaxMa = 25,
  } = opts;
  return specs.map((p, idx) => {
    const pos = startOffset + idx * pitch;
    const isHorizontal = side === 'bottom' || side === 'top';
    return {
      id: p.id,
      name: p.name,
      shortLabel: p.shortLabel ?? p.id,
      x: isHorizontal ? pos : fixedCoord,
      y: isHorizontal ? fixedCoord : pos,
      side,
      electricalType: p.type,
      maxVoltage: p.maxV ?? defaultMaxV,
      maxCurrentMa: p.maxMa ?? (p.type === 'power' ? 500 : defaultMaxMa),
      optional: p.optional ?? (p.type !== 'ground' && p.type !== 'power'),
      requiresSeriesResistor: p.requiresSeriesResistor,
      isInductiveLoad: p.isInductiveLoad,
    };
  });
}

/**
 * Standard simplified MCU electrical model: provides regulated power rails,
 * GND tie, and an optional active GPIO output pin for simple LED/sensor circuits.
 */
export function buildSimplifiedMcuElements(opts: {
  instanceId: string;
  pinNetMap: Record<string, string>;
  vcc5Pin?: string;
  vcc33Pin?: string;
  gndPins: string[];
  activeGpioPin?: string;
  gpioActive?: boolean;
  logicVoltage?: number;
}): MnaElement[] {
  const {
    instanceId,
    pinNetMap,
    vcc5Pin,
    vcc33Pin,
    gndPins,
    activeGpioPin,
    gpioActive = true,
    logicVoltage = 3.3,
  } = opts;
  const elements: MnaElement[] = [];
  const primaryGnd = gndPins.find((g) => pinNetMap[g]) ?? gndPins[0];
  const gndNet = pinNetMap[primaryGnd];

  gndPins.forEach((g) => {
    if (g !== primaryGnd && pinNetMap[g] && gndNet) {
      elements.push({
        kind: 'resistor',
        id: `mcu_gnd_${instanceId}_${g}`,
        nodeA: pinNetMap[g],
        nodeB: gndNet,
        resistance: 0.05,
        pinAId: g,
        pinBId: primaryGnd,
      });
    }
  });

  if (vcc5Pin && pinNetMap[vcc5Pin] && gndNet) {
    elements.push({
      kind: 'voltage_source',
      id: `mcu_5v_${instanceId}`,
      posNode: pinNetMap[vcc5Pin],
      negNode: gndNet,
      voltage: 5.0,
      seriesResistance: 0.25,
      posPinId: vcc5Pin,
    });
  }
  if (vcc33Pin && pinNetMap[vcc33Pin] && gndNet) {
    elements.push({
      kind: 'voltage_source',
      id: `mcu_33v_${instanceId}`,
      posNode: pinNetMap[vcc33Pin],
      negNode: gndNet,
      voltage: 3.3,
      seriesResistance: 0.35,
      posPinId: vcc33Pin,
    });
  }
  if (activeGpioPin && pinNetMap[activeGpioPin] && gndNet) {
    elements.push({
      kind: 'voltage_source',
      id: `mcu_io_${instanceId}_${activeGpioPin}`,
      posNode: pinNetMap[activeGpioPin],
      negNode: gndNet,
      voltage: gpioActive ? logicVoltage : 0,
      seriesResistance: 35,
      posPinId: activeGpioPin,
    });
  }
  return elements;
}

/**
 * Shared 3.3V / 5V MCU checker rules (logic-level mismatch, input-only, strapping, ADC).
 */
export function runMcuLogicChecker(opts: {
  boardName: string;
  instanceId: string;
  pins: PinDefinition[];
  connectedPins: Record<string, boolean>;
  runtime: PartRuntimeState;
  logicVoltage: 3.3 | 5;
  fiveVoltTolerantPins?: Set<string>;
  inputOnlyPins?: Set<string>;
  strappingPins?: Set<string>;
  adcMaxVoltage?: number;
  maxPinCurrentMa?: number;
}): Diagnostic[] {
  const {
    boardName,
    instanceId,
    pins,
    connectedPins,
    runtime,
    logicVoltage,
    fiveVoltTolerantPins = new Set(),
    inputOnlyPins = new Set(),
    strappingPins = new Set(),
    adcMaxVoltage = logicVoltage,
    maxPinCurrentMa = logicVoltage === 3.3 ? 12 : 20,
  } = opts;
  const diags: Diagnostic[] = [];

  for (const pin of pins) {
    if (!connectedPins[pin.id]) continue;
    if (pin.electricalType === 'power' || pin.electricalType === 'ground') continue;

    const v = runtime.pinVoltages[pin.id] ?? 0;
    const iMa = Math.abs((runtime.pinCurrents[pin.id] ?? 0) * 1000);

    if (logicVoltage === 3.3 && !fiveVoltTolerantPins.has(pin.id) && v > 3.65) {
      diags.push({
        id: `mcu_ov_${instanceId}_${pin.id}`,
        severity: 'error',
        title: `${boardName}: 5V Into 3.3V Pin (${pin.shortLabel ?? pin.id})`,
        message: `${pin.name} sees ${formatVoltage(v)}, exceeding ${boardName}'s 3.3V maximum I/O rating.`,
        fixHint: 'Use a resistor voltage divider or bidirectional logic level shifter.',
        partInstanceIds: [instanceId],
        pinRefs: [{ partInstanceId: instanceId, pinId: pin.id }],
        wireIds: [],
      });
    } else if (pin.electricalType === 'analog' && v > adcMaxVoltage + 0.15) {
      diags.push({
        id: `mcu_adc_${instanceId}_${pin.id}`,
        severity: 'warning',
        title: `${boardName}: ADC Range Exceeded on ${pin.shortLabel ?? pin.id}`,
        message: `${pin.name} sees ${formatVoltage(v)}, above the ${adcMaxVoltage.toFixed(1)}V ADC limit (readings will clip).`,
        fixHint: `Scale the analog signal below ${adcMaxVoltage.toFixed(1)}V using a voltage divider.`,
        partInstanceIds: [instanceId],
        pinRefs: [{ partInstanceId: instanceId, pinId: pin.id }],
        wireIds: [],
      });
    }

    if (iMa > maxPinCurrentMa) {
      diags.push({
        id: `mcu_oi_${instanceId}_${pin.id}`,
        severity: 'warning',
        title: `${boardName}: High GPIO Current on ${pin.shortLabel ?? pin.id}`,
        message: `Drawing ${formatCurrent(iMa / 1000)} exceeds the safe ~${maxPinCurrentMa} mA per-pin limit.`,
        fixHint: 'Add a series resistor or drive heavy loads through a MOSFET or transistor.',
        partInstanceIds: [instanceId],
        pinRefs: [{ partInstanceId: instanceId, pinId: pin.id }],
        wireIds: [],
      });
    }

    if (inputOnlyPins.has(pin.id)) {
      diags.push({
        id: `mcu_inonly_${instanceId}_${pin.id}`,
        severity: 'info',
        title: `${pin.shortLabel ?? pin.id} Is Input-Only`,
        message: `${pin.name} cannot be used as an output pin and lacks internal pull-up/pull-down resistors.`,
        fixHint: 'Use it only for sensor/ADC inputs with an external pull resistor if needed.',
        partInstanceIds: [instanceId],
        pinRefs: [{ partInstanceId: instanceId, pinId: pin.id }],
        wireIds: [],
      });
    }

    if (strappingPins.has(pin.id)) {
      diags.push({
        id: `mcu_strap_${instanceId}_${pin.id}`,
        severity: 'info',
        title: `Boot Strapping Pin (${pin.shortLabel ?? pin.id})`,
        message: `${pin.name} affects boot mode at reset/power-up.`,
        fixHint: 'Ensure external circuitry does not force the wrong logic level during reset.',
        partInstanceIds: [instanceId],
        pinRefs: [{ partInstanceId: instanceId, pinId: pin.id }],
        wireIds: [],
      });
    }
  }
  return diags;
}

/**
 * Gritty flat-vector PCB board shell with slate body, dark outline, corner screws,
 * silkscreen header, IC package, and status LED.
 */
export function GrittyBoardBody({
  width,
  height,
  title,
  subtitle,
  accent = '#fb923c',
  bodyFill = '#1e2633',
  icLabel,
  hasUsb = true,
  isRunning = false,
}: {
  width: number;
  height: number;
  title: string;
  subtitle: string;
  accent?: string;
  bodyFill?: string;
  icLabel?: string;
  hasUsb?: boolean;
  isRunning?: boolean;
}) {
  return (
    <g>
      <rect
        x={4}
        y={4}
        width={width - 8}
        height={height - 8}
        rx={9}
        fill={bodyFill}
        stroke="#0b101b"
        strokeWidth={2.4}
      />
      <rect
        x={8}
        y={8}
        width={width - 16}
        height={height - 16}
        rx={6}
        fill="none"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth={0.9}
        strokeDasharray="3 2"
      />
      {/* Subtle copper trace lines + slotted brass mounting screws */}
      <g stroke="rgba(255,255,255,0.14)" strokeWidth={1} fill="none">
        <line x1={18} y1={height / 2} x2={width / 2 - 22} y2={height / 2} />
        <line x1={width / 2 + 22} y1={height / 2} x2={width - 18} y2={height / 2} />
      </g>
      {[
        [13, 13],
        [width - 13, 13],
        [13, height - 13],
        [width - 13, height - 13],
      ].map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r={4.2} fill="#475569" stroke="#0b0e14" strokeWidth={1.4} />
          <circle cx={cx} cy={cy} r={2.3} fill="#d97706" stroke="#0b0e14" strokeWidth={0.9} />
          <line x1={cx - 1.6} y1={cy - 1.6} x2={cx + 1.6} y2={cy + 1.6} stroke="#0b0e14" strokeWidth={1} />
        </g>
      ))}
      {hasUsb && (
        <rect
          x={width / 2 - 14}
          y={1}
          width={28}
          height={12}
          rx={2.5}
          fill="#64748b"
          stroke="#0f172a"
          strokeWidth={1.5}
        />
      )}
      {icLabel && (
        <g>
          <rect
            x={width / 2 - 22}
            y={height / 2 - 18}
            width={44}
            height={36}
            rx={4}
            fill="#111827"
            stroke="#020617"
            strokeWidth={1.6}
          />
          <text
            x={width / 2}
            y={height / 2 + 2}
            textAnchor="middle"
            fill="#cbd5e1"
            fontSize={7.2}
            fontWeight={700}
            fontFamily="JetBrains Mono, monospace"
          >
            {icLabel}
          </text>
        </g>
      )}
      <text
        x={width / 2}
        y={25}
        textAnchor="middle"
        fill="#f8fafc"
        fontSize={9}
        fontWeight={800}
        fontFamily="JetBrains Mono, monospace"
      >
        {title}
      </text>
      <text
        x={width / 2}
        y={34}
        textAnchor="middle"
        fill={accent}
        fontSize={6.5}
        fontWeight={600}
        fontFamily="JetBrains Mono, monospace"
      >
        {subtitle}
      </text>
      {/* Power status LED */}
      <circle
        cx={width - 24}
        cy={21}
        r={3}
        fill={isRunning ? '#22c55e' : '#64748b'}
        stroke="#0f172a"
        strokeWidth={1}
      />
    </g>
  );
}

/**
 * Gritty flat-vector DIP IC body with pin-1 notch and thick outlines.
 */
export function GrittyDipIcBody({
  width,
  height,
  title,
  subtitle,
  accent = '#fb923c',
}: {
  width: number;
  height: number;
  title: string;
  subtitle: string;
  accent?: string;
}) {
  return (
    <g>
      <rect
        x={6}
        y={4}
        width={width - 12}
        height={height - 8}
        rx={5}
        fill="#1e2430"
        stroke="#090d16"
        strokeWidth={2.4}
      />
      <path
        d={`M ${width / 2 - 8} 4 A 8 8 0 0 0 ${width / 2 + 8} 4`}
        fill="#0f172a"
        stroke="#334155"
        strokeWidth={1}
      />
      <circle cx={15} cy={14} r={2.2} fill={accent} />
      <text
        x={width / 2}
        y={height / 2 - 2}
        textAnchor="middle"
        fill="#f8fafc"
        fontSize={9.5}
        fontWeight={800}
        fontFamily="JetBrains Mono, monospace"
      >
        {title}
      </text>
      <text
        x={width / 2}
        y={height / 2 + 10}
        textAnchor="middle"
        fill={accent}
        fontSize={6.5}
        fontWeight={600}
        fontFamily="JetBrains Mono, monospace"
      >
        {subtitle}
      </text>
    </g>
  );
}

export function mcuLiveReading(
  runtime: PartRuntimeState,
  railPinId: string,
  labelPrefix: string
): PartLiveReading {
  const v = Math.abs(runtime.pinVoltages[railPinId] ?? 0);
  return {
    label: `${labelPrefix} ${formatVoltage(v)} (Sim Model)`,
    status: 'normal',
  };
}
