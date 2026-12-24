import { MentorCircuitSnapshot } from '@/mentor/mentorHook';

export type BadgeId =
  | 'first-working-circuit'
  | 'fixed-short-circuit'
  | 'first-arduino-sketch'
  | 'first-sensor-project'
  | 'real-world-solution';

export type StudentLevel = 'Beginner' | 'Builder' | 'Maker';

export interface BadgeDefinition {
  id: BadgeId;
  title: string;
  subtitle: string;
  iconKey: 'zap' | 'shield' | 'cpu' | 'gauge' | 'rocket';
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-working-circuit',
    title: 'First Working Circuit',
    subtitle: 'Ran a healthy circuit with real current flowing and 0 errors.',
    iconKey: 'zap',
  },
  {
    id: 'fixed-short-circuit',
    title: 'Fixed a Short Circuit',
    subtitle: 'Caught an overcurrent or short-circuit hazard and resolved it safely.',
    iconKey: 'shield',
  },
  {
    id: 'first-arduino-sketch',
    title: 'First Arduino Sketch',
    subtitle: 'Compiled and ran an Arduino Uno sketch with live I/O or Serial output.',
    iconKey: 'cpu',
  },
  {
    id: 'first-sensor-project',
    title: 'First Sensor Project',
    subtitle: 'Wired and ran a circuit reading an analog or digital input.',
    iconKey: 'gauge',
  },
  {
    id: 'real-world-solution',
    title: 'Built a Real-World Solution',
    subtitle: 'Engineered a multi-stage system (driver, transistor switch, or sensor telemetry).',
    iconKey: 'rocket',
  },
];

export interface BadgeProgressState {
  studentName: string;
  earned: Partial<Record<BadgeId, string>>;
  sawShortHazard: boolean;
}

export function getStudentLevel(earnedCount: number): StudentLevel {
  if (earnedCount >= 4) return 'Maker';
  if (earnedCount >= 2) return 'Builder';
  return 'Beginner';
}

function hasShortOrOvercurrentHazard(snapshot: Readonly<MentorCircuitSnapshot>): boolean {
  return snapshot.checker.diagnostics.some(
    (d) =>
      d.id.startsWith('bat_short_') ||
      d.id.startsWith('bat_overload_') ||
      d.id.startsWith('global_singular_loop') ||
      d.id.startsWith('led_no_res_') ||
      d.id.startsWith('usb_over_') ||
      d.id.startsWith('uno_pin_oc_')
  );
}

/**
 * Pure badge progression evaluator. Never mutates input state or simulator core.
 */
export function evaluateBadgeProgress(
  snapshot: Readonly<MentorCircuitSnapshot>,
  prev: BadgeProgressState,
  nowIso = new Date().toISOString()
): { nextState: BadgeProgressState; newlyEarned: BadgeId[] } {
  const nextEarned: Partial<Record<BadgeId, string>> = { ...prev.earned };
  const newlyEarned: BadgeId[] = [];

  const grant = (id: BadgeId) => {
    if (!nextEarned[id]) {
      nextEarned[id] = nowIso;
      newlyEarned.push(id);
    }
  };

  const hazardActiveNow = hasShortOrOvercurrentHazard(snapshot);
  const sawShortHazard = prev.sawShortHazard || hazardActiveNow;

  const isHealthy =
    snapshot.parts.length >= 2 &&
    snapshot.wires.length >= 2 &&
    snapshot.checker.errorCount === 0;

  const hasLiveCurrent =
    snapshot.isRunning &&
    snapshot.wires.some((w) => Math.abs(w.currentMa) > 0.05);

  // 1. First Working Circuit
  if (isHealthy && hasLiveCurrent) {
    grant('first-working-circuit');
  }

  // 2. Fixed a Short Circuit
  if (
    sawShortHazard &&
    !hazardActiveNow &&
    snapshot.checker.errorCount === 0 &&
    snapshot.parts.length >= 2 &&
    snapshot.wires.length >= 1
  ) {
    grant('fixed-short-circuit');
  }

  // 3. First Arduino Sketch
  const unoPart = snapshot.parts.find((p) => p.partId === 'arduino-uno');
  const unoActivePin =
    unoPart?.pins.some(
      (pin) =>
        (pin.electricalType === 'digital' || pin.electricalType === 'pwm') &&
        (Math.abs(pin.currentMa) > 0.05 || pin.voltageV > 0.5)
    ) ?? false;
  if (
    snapshot.isRunning &&
    snapshot.arduino.hasUno &&
    snapshot.arduino.compiledOk &&
    (snapshot.arduino.serialLines.length > 0 || unoActivePin)
  ) {
    grant('first-arduino-sketch');
  }

  // 4. First Sensor Project
  const hasInputPart = snapshot.parts.some((p) => p.category === 'input');
  if (snapshot.isRunning && isHealthy && hasInputPart && snapshot.wires.length >= 2) {
    grant('first-sensor-project');
  }

  // 5. Built a Real-World Solution
  const hasDriverOrTransistor = snapshot.parts.some(
    (p) => p.partId === 'l293d' || p.partId === 'npn-transistor' || p.partId === 'timer-555'
  );
  const hasActuator = snapshot.parts.some(
    (p) =>
      p.partId === 'dc-motor' ||
      p.partId === 'servo' ||
      p.partId === 'buzzer' ||
      p.partId === 'led'
  );
  const hasSensorTelemetry =
    snapshot.arduino.hasUno &&
    hasInputPart &&
    (snapshot.arduino.serialLines.length > 0 || hasActuator);

  if (
    snapshot.isRunning &&
    isHealthy &&
    snapshot.parts.length >= 3 &&
    snapshot.wires.length >= 4 &&
    ((hasDriverOrTransistor && hasActuator) || hasSensorTelemetry)
  ) {
    grant('real-world-solution');
  }

  return {
    nextState: {
      studentName: prev.studentName,
      earned: nextEarned,
      sawShortHazard,
    },
    newlyEarned,
  };
}
