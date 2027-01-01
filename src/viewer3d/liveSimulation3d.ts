import { LED_SPECS, LedProps } from '@/parts/definitions/led';
import { PartDefinition, PartRuntimeState } from '@/parts/types';

const EMPTY_RT: PartRuntimeState = {
  pinVoltages: {},
  pinCurrents: {},
  powerWatts: 0,
  simTimeSec: 0,
};

export interface Led3DVisualState {
  colorHex: number;
  brightness: number;
  emissiveIntensity: number;
  haloOpacity: number;
  burnedOut: boolean;
}

export interface MotorFan3DSpeed {
  kind: 'motor' | 'fan';
  radPerSec: number;
  rpm: number;
  voltage: number;
}

export type Display3DState =
  | {
      kind: 'oled';
      powered: boolean;
      line1: string;
      statusLine: string;
    }
  | {
      kind: 'lcd';
      powered: boolean;
      line1: string;
      line2: string;
    }
  | {
      kind: 'seven-segment';
      segments: Record<'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'dp', number>;
      burnedOut: boolean;
    };

export interface WireCurrentDotMotion3D {
  active: boolean;
  direction: 1 | -1;
  speed: number;
}

const SEVEN_SEG_IDS: Array<'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'dp'> = [
  'a',
  'b',
  'c',
  'd',
  'e',
  'f',
  'g',
  'dp',
];

/**
 * Computes real current-proportional brightness, RGB color mixing, halo opacity,
 * and burnout state for single-color LEDs and 4-pin RGB LEDs.
 */
export function computeLed3DState(
  def: PartDefinition,
  props: Record<string, unknown>,
  runtime: PartRuntimeState | undefined,
  isRunning: boolean
): Led3DVisualState {
  const rt = runtime ?? EMPTY_RT;
  const isRgb = def.id === 'rgb-led' || def.id === 'rgb-led-ca';

  if (isRgb) {
    const ir = Math.abs(rt.pinCurrents.r ?? 0) * 1000;
    const ig = Math.abs(rt.pinCurrents.g ?? 0) * 1000;
    const ib = Math.abs(rt.pinCurrents.b ?? 0) * 1000;
    const maxMa = Math.max(ir, ig, ib);
    const burnedOut = isRunning && maxMa > 30;

    if (!isRunning || maxMa < 0.05) {
      return {
        colorHex: 0xcbd5e1,
        brightness: 0,
        emissiveIntensity: 0.06,
        haloOpacity: 0,
        burnedOut: false,
      };
    }

    const scale = Math.max(20, maxMa);
    const rr = Math.min(255, Math.round((ir / scale) * 255));
    const gg = Math.min(255, Math.round((ig / scale) * 255));
    const bb = Math.min(255, Math.round((ib / scale) * 255));
    const colorHex = burnedOut ? 0x2a1a14 : (rr << 16) | (gg << 8) | bb;
    const brightness = Math.min(1.4, maxMa / 20);
    return {
      colorHex,
      brightness: burnedOut ? 0 : brightness,
      emissiveIntensity: burnedOut ? 0.25 : 0.25 + brightness * 2.15,
      haloOpacity: burnedOut ? 0 : brightness > 0.06 ? Math.min(0.46, brightness * 0.34) : 0,
      burnedOut,
    };
  }

  const colorKey = (props.color as LedProps['color']) ?? (def.id === 'uv-led-395nm' ? 'blue' : 'red');
  const spec = LED_SPECS[colorKey] ?? LED_SPECS.red;
  const baseHex = parseInt(spec.core.replace('#', ''), 16) || 0xe11d48;
  const ma = Math.abs(rt.pinCurrents.anode ?? 0) * 1000;
  const liveRead = def.getLiveReading?.(rt, props);
  const burnedOut = Boolean(isRunning && (ma > 30 || liveRead?.burnedOut));

  if (burnedOut) {
    return {
      colorHex: 0x2a1a14,
      brightness: 0,
      emissiveIntensity: 0.25,
      haloOpacity: 0,
      burnedOut: true,
    };
  }

  const brightness = isRunning ? Math.min(1.4, ma / 20) : 0;
  const lit = isRunning && ma > 0.05;
  return {
    colorHex: baseHex,
    brightness,
    emissiveIntensity: lit ? 0.25 + brightness * 2.15 : 0.06,
    haloOpacity: lit && brightness > 0.06 ? Math.min(0.46, brightness * 0.34) : 0,
    burnedOut: false,
  };
}

/**
 * Computes spin angular velocity (rad/s) and RPM for brushed DC motors, TT gear motors,
 * vibration motors, and 12V 4-pin PWM cooling fans.
 */
export function computeMotorAndFan3DSpeed(
  def: PartDefinition,
  props: Record<string, unknown>,
  runtime: PartRuntimeState | undefined,
  isRunning: boolean
): MotorFan3DSpeed {
  const rt = runtime ?? EMPTY_RT;
  if (def.id === 'fan-12v-pwm') {
    const v12 = (rt.pinVoltages.v12 ?? 0) - (rt.pinVoltages.gnd ?? 0);
    const pwm = rt.pinVoltages.pwm !== undefined ? rt.pinVoltages.pwm : 3.3;
    const clampedPwm = Math.max(0, Math.min(5, pwm));
    if (!isRunning || v12 < 5.5) {
      return { kind: 'fan', radPerSec: 0, rpm: 0, voltage: v12 };
    }
    const rpm = Math.round((v12 / 12) * (600 + (clampedPwm / 5) * 1800));
    const radPerSec = (rpm / 60) * Math.PI * 2 * 0.25;
    return { kind: 'fan', radPerSec, rpm, voltage: v12 };
  }

  const vDiff =
    (rt.pinVoltages.a ?? rt.pinVoltages.pos ?? 0) -
    (rt.pinVoltages.b ?? rt.pinVoltages.neg ?? 0);
  const ratedV = Math.max(1, Number(props.ratedVoltage ?? 9));
  if (!isRunning || Math.abs(vDiff) <= 0.3) {
    return { kind: 'motor', radPerSec: 0, rpm: 0, voltage: vDiff };
  }
  const rpm = Math.round((vDiff / ratedV) * 240);
  return { kind: 'motor', radPerSec: vDiff * 3.6, rpm, voltage: vDiff };
}

/**
 * Computes target horn angle (0..180 deg) for SG90 / MG996R positional servos.
 */
export function computeServo3DAngleDeg(
  _def: PartDefinition,
  props: Record<string, unknown>,
  runtime: PartRuntimeState | undefined,
  isRunning: boolean
): number {
  const rt = runtime ?? EMPTY_RT;
  const vcc = (rt.pinVoltages.vcc ?? 0) - (rt.pinVoltages.gnd ?? 0);
  const sigV = (rt.pinVoltages.sig ?? 0) - (rt.pinVoltages.gnd ?? 0);
  const fallbackDeg = Math.max(0, Math.min(180, Number(props.angle ?? 90)));
  if (isRunning && vcc >= 4.0 && sigV > 0.05) {
    return Math.max(0, Math.min(180, (sigV / 5) * 180));
  }
  return fallbackDeg;
}

/**
 * Evaluates live power & output text/segment states for OLED, parallel/I2C LCD, and 7-segment displays.
 */
export function computeDisplay3DState(
  def: PartDefinition,
  props: Record<string, unknown>,
  runtime: PartRuntimeState | undefined,
  isRunning: boolean
): Display3DState {
  const rt = runtime ?? EMPTY_RT;

  if (
    def.id === 'oled-ssd1306' ||
    def.id === 'oled-ssd1306-128x32' ||
    def.id === 'oled-sh1106'
  ) {
    const vcc = (rt.pinVoltages.vcc ?? 0) - (rt.pinVoltages.gnd ?? 0);
    const powered = isRunning && vcc >= 2.8;
    return {
      kind: 'oled',
      powered,
      line1: String(props.textLine ?? 'OLED 128x64 OK'),
      statusLine: powered ? `0x3C · ${vcc.toFixed(1)}V` : 'OLED OFF',
    };
  }

  if (def.id === 'seven-segment') {
    const vCom = rt.pinVoltages.com ?? rt.pinVoltages.com2 ?? 0;
    const segments = {} as Record<'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'dp', number>;
    let maxMa = 0;
    for (const seg of SEVEN_SEG_IDS) {
      const vSeg = rt.pinVoltages[seg] ?? 0;
      const ma = Math.abs(rt.pinCurrents[seg] ?? 0) * 1000;
      if (ma > maxMa) maxMa = ma;
      const on = isRunning && (vSeg - vCom > 1.2 || ma > 0.4);
      segments[seg] = on ? Math.min(1.3, Math.max(0.25, ma / 15)) : 0;
    }
    return {
      kind: 'seven-segment',
      segments,
      burnedOut: isRunning && maxMa > 30,
    };
  }

  const vSupply =
    rt.pinVoltages.vdd !== undefined || rt.pinVoltages.vss !== undefined
      ? (rt.pinVoltages.vdd ?? 0) - (rt.pinVoltages.vss ?? 0)
      : (rt.pinVoltages.vcc ?? 0) - (rt.pinVoltages.gnd ?? 0);
  const powered = isRunning && vSupply >= 4.0;
  return {
    kind: 'lcd',
    powered,
    line1: String(props.line1 ?? 'CircuitForge v1'),
    line2: String(props.line2 ?? 'Ready'),
  };
}

/**
 * Returns true when a component is actively overheating, over-current, shorted, or burned out
 * during live simulation so the 3D viewer can emit smoke (and red-hot glow on resistors).
 */
export function isPartBurning3D(
  def: PartDefinition,
  props: Record<string, unknown>,
  runtime: PartRuntimeState | undefined,
  isRunning: boolean
): boolean {
  if (!isRunning || !runtime) return false;

  if (
    def.id === 'led' ||
    def.id === 'rgb-led' ||
    def.id === 'rgb-led-ca' ||
    def.id === 'uv-led-395nm'
  ) {
    return computeLed3DState(def, props, runtime, isRunning).burnedOut;
  }

  if (def.id === 'seven-segment') {
    const disp = computeDisplay3DState(def, props, runtime, isRunning);
    return disp.kind === 'seven-segment' && disp.burnedOut;
  }

  if (def.id === 'resistor') {
    const rated = Number(props.powerRating ?? 0.25);
    return runtime.powerWatts > rated;
  }

  if (def.id === 'battery') {
    return Math.abs(runtime.pinCurrents.pos ?? 0) > 1.2;
  }

  if (def.id === 'capacitor') {
    const vCap = (runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0);
    const ratedV = Number(props.ratedVoltage ?? 16);
    return vCap < -1.0 || vCap > ratedV;
  }

  // Check pin over-voltage ceilings
  for (const pin of def.pins) {
    if (pin.maxVoltage !== undefined) {
      const pv = runtime.pinVoltages[pin.id];
      if (pv !== undefined && Math.abs(pv) > pin.maxVoltage + 0.6) {
        return true;
      }
    }
  }

  const liveRead = def.getLiveReading?.(runtime, props);
  return liveRead?.status === 'danger' && runtime.powerWatts > 0.3;
}

/**
 * Computes current dot visibility, flow direction, and animation speed along a 3D jumper wire.
 */
export function computeWireCurrentDotMotion3D(
  currentAmps: number,
  isRunning: boolean,
  showDots: boolean
): WireCurrentDotMotion3D {
  const active = isRunning && showDots && Math.abs(currentAmps) >= 1e-4;
  return {
    active,
    direction: currentAmps >= 0 ? 1 : -1,
    speed: Math.min(1.8, 0.28 + Math.abs(currentAmps) * 18),
  };
}

/**
 * Shared 3D performance budget tuned for older integrated-GPU laptops.
 */
export const VIEWER_3D_PERF_BUDGET = {
  maxLights: 2,
  shadowsEnabled: false,
  sparkyAutoHideFps: 36,
  sparkyAutoHidePartCount: 65,
  autoLiteFps: 28,
  criticalLiteFps: 18,
} as const;

export interface PerfWatchdogResult3D {
  nextSlowWindows: number;
  hideSparky: boolean;
  activateLite3D: boolean;
}

/**
 * Two-tier adaptive watchdog:
 * 1. Hides the optional Sparky 3D mascot first if frame rate dips below 36 FPS or part count is high.
 * 2. Switches to Lite 3D automatically after 2 consecutive <28 FPS windows (or immediately at <18 FPS).
 */
export function evaluate3DPerformanceWatchdog(opts: {
  currentFps: number;
  slowWindows: number;
  isLite3D: boolean;
  showSparky3D: boolean;
  partCount: number;
}): PerfWatchdogResult3D {
  if (opts.isLite3D) {
    return { nextSlowWindows: 0, hideSparky: false, activateLite3D: false };
  }

  let hideSparky =
    opts.showSparky3D &&
    (opts.currentFps < VIEWER_3D_PERF_BUDGET.sparkyAutoHideFps ||
      opts.partCount >= VIEWER_3D_PERF_BUDGET.sparkyAutoHidePartCount);

  if (opts.currentFps < VIEWER_3D_PERF_BUDGET.criticalLiteFps) {
    return { nextSlowWindows: 2, hideSparky: true, activateLite3D: true };
  }

  if (opts.currentFps < VIEWER_3D_PERF_BUDGET.autoLiteFps) {
    const nextSlowWindows = opts.slowWindows + 1;
    const activateLite3D = nextSlowWindows >= 2;
    if (activateLite3D) hideSparky = true;
    return { nextSlowWindows, hideSparky, activateLite3D };
  }

  return { nextSlowWindows: 0, hideSparky, activateLite3D: false };
}
