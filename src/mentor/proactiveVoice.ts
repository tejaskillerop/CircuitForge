import { MentorCircuitSnapshot, subscribeMentorSnapshot } from './mentorHook';
import { sparkyVoice, SparkyVoiceController } from './voiceEngine';

export interface ProactiveVoiceCandidate {
  remarkKey: string;
  sentence: string;
  level: 'important' | 'chatty';
  kind: 'warning' | 'cheer';
}

/**
 * Picks at most ONE concise spoken remark from the current circuit snapshot,
 * prioritizing critical hazards (burnout, short circuit, wrong voltage) and major wins.
 */
export function selectProactiveVoiceCandidate(
  snapshot: Readonly<MentorCircuitSnapshot>
): ProactiveVoiceCandidate | null {
  if (snapshot.parts.length === 0) return null;

  // 1. Critical safety hazards ('important')
  for (const diag of snapshot.checker.diagnostics) {
    const id = diag.id.toLowerCase();
    const msg = `${diag.title} ${diag.message}`.toLowerCase();

    if (id.startsWith('bat_short_') || id.startsWith('global_singular_loop') || msg.includes('short circuit')) {
      return {
        remarkKey: `warn:${diag.id}`,
        sentence: 'Heads up, there is a short circuit directly across your power source!',
        level: 'important',
        kind: 'warning',
      };
    }

    if (
      id.startsWith('led_no_res_') ||
      id.startsWith('led_high_ma_') ||
      msg.includes('burn out') ||
      msg.includes('pop')
    ) {
      return {
        remarkKey: `warn:${diag.id}`,
        sentence: 'Careful, that LED needs a resistor or it might burn out!',
        level: 'important',
        kind: 'warning',
      };
    }

    if (
      id.includes('overvolt') ||
      msg.includes('wrong voltage') ||
      msg.includes('exceeds') ||
      msg.includes('3.3v')
    ) {
      return {
        remarkKey: `warn:${diag.id}`,
        sentence: 'Watch out, that voltage is too high for the connected pin!',
        level: 'important',
        kind: 'warning',
      };
    }

    if (id.startsWith('global_mcu_inductive_') || id.startsWith('uno_pin_oc_')) {
      return {
        remarkKey: `warn:${diag.id}`,
        sentence: 'Careful, driving that load straight from a microcontroller pin can overload it!',
        level: 'important',
        kind: 'warning',
      };
    }
  }

  // 2. Small win cheer when circuit first runs cleanly with real current ('important')
  const hasRealFlow = snapshot.wires.some((w) => Math.abs(w.currentMa) >= 0.05);
  if (
    snapshot.isRunning &&
    snapshot.parts.length >= 2 &&
    snapshot.wires.length >= 2 &&
    snapshot.checker.errorCount === 0 &&
    hasRealFlow
  ) {
    return {
      remarkKey: 'cheer:first-working-circuit',
      sentence: 'Awesome, your circuit is running cleanly with zero errors!',
      level: 'important',
      kind: 'cheer',
    };
  }

  // 3. Gentle chatty hints ('chatty')
  for (const diag of snapshot.checker.diagnostics) {
    if (diag.severity !== 'info') {
      return {
        remarkKey: `tip:${diag.id}`,
        sentence: `${diag.title}.`,
        level: 'chatty',
        kind: 'warning',
      };
    }
  }

  return null;
}

export function evaluateProactiveVoice(
  snapshot: Readonly<MentorCircuitSnapshot>,
  controller: SparkyVoiceController = sparkyVoice
): boolean {
  const candidate = selectProactiveVoiceCandidate(snapshot);
  if (!candidate) return false;
  return controller.speakProactive(
    candidate.remarkKey,
    candidate.sentence,
    candidate.level,
    candidate.kind
  );
}

let monitorInitialized = false;

/**
 * Starts the debounced background voice observer & global Esc stop handler in the browser.
 */
export function startProactiveVoiceMonitor(): () => void {
  if (typeof window === 'undefined' || monitorInitialized) {
    return () => {};
  }
  monitorInitialized = true;

  let quietTimer: ReturnType<typeof setTimeout> | null = null;
  let lastPartCount = 0;

  const unsubSnapshot = subscribeMentorSnapshot((snapshot) => {
    // Notice rapid edits reset the quiet-moment debounce timer
    if (quietTimer) clearTimeout(quietTimer);
    const delayMs = snapshot.parts.length !== lastPartCount ? 1100 : 850;
    lastPartCount = snapshot.parts.length;

    quietTimer = setTimeout(() => {
      evaluateProactiveVoice(snapshot, sparkyVoice);
    }, delayMs);
  });

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      sparkyVoice.stopSpeaking('esc');
    }
  };
  window.addEventListener('keydown', onKeyDown);

  return () => {
    if (quietTimer) clearTimeout(quietTimer);
    unsubSnapshot();
    window.removeEventListener('keydown', onKeyDown);
    monitorInitialized = false;
  };
}
