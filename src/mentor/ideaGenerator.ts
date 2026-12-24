import { MentorCircuitSnapshot } from './mentorHook';

export interface ProjectIdeaSet {
  headline: string;
  ideas: string[];
}

interface IdeaTemplate {
  id: string;
  requiresAny: string[];
  title: string;
  description: string;
}

const IDEA_POOL: IdeaTemplate[] = [
  {
    id: 'plant-watering-alarm',
    requiresAny: ['potentiometer', 'arduino-uno', 'buzzer'],
    title: 'Automated Plant Watering Alarm',
    description:
      'Replace the potentiometer with a soil-moisture divider on A0 so a buzzer or pump triggers when soil dries below your threshold.',
  },
  {
    id: 'baby-room-monitor',
    requiresAny: ['potentiometer', 'arduino-uno', 'led'],
    title: 'Baby Room Comfort Monitor',
    description:
      'Read an analog temperature/light sensor on A0 and fade a soft nightlight LED on D9 while alerting if room temperature drifts outside 20–24°C.',
  },
  {
    id: 'greenhouse-fan',
    requiresAny: ['dc-motor', 'l293d', 'arduino-uno', 'potentiometer'],
    title: 'Greenhouse Overheat Cooling Fan',
    description:
      'Use an analog thermal sensor on A0 to ramp DC motor speed smoothly through L293D EN1 PWM when heat rises.',
  },
  {
    id: 'smart-pillbox',
    requiresAny: ['push-button', 'led', 'arduino-uno', 'buzzer'],
    title: 'Smart Medicine Pillbox Reminder',
    description:
      'Pulse an alert LED or piezo chime at scheduled intervals until a patient presses the tactile push button to confirm their dose.',
  },
  {
    id: 'automatic-pet-feeder',
    requiresAny: ['servo', 'dc-motor', 'l293d', 'push-button'],
    title: 'Timed Pet Feeder Gate',
    description:
      'Drive a dispensing flap or auger via servo/L293D on schedule with a push button for manual top-up.',
  },
  {
    id: 'water-tank-level',
    requiresAny: ['led', 'resistor', 'arduino-uno', 'npn-transistor'],
    title: 'Overhead Water Tank Level Indicator',
    description:
      'Use probe resistances or a float divider to light green/amber/red LEDs as tank level moves from full to empty.',
  },
  {
    id: 'fridge-door-alarm',
    requiresAny: ['toggle-switch', 'push-button', 'buzzer', 'timer-555'],
    title: 'Freezer Door Left-Open Alarm',
    description:
      'Wait 20 seconds using millis() or a 555 timer after the door switch opens, then sound a piezo alarm to save spoiled food.',
  },
  {
    id: 'battery-health-gauge',
    requiresAny: ['battery', 'resistor', 'potentiometer', 'arduino-uno'],
    title: 'Portable Battery Health Monitor',
    description:
      'Use a resistor divider into A0 to measure battery voltage sag under load and log millivolts over Serial.',
  },
  {
    id: 'smart-blinds',
    requiresAny: ['l293d', 'dc-motor', 'potentiometer', 'toggle-switch'],
    title: 'Automated Sunlight Window Blinds',
    description:
      'Compare a light-dependent divider on A0 against a limit switch to open blinds at sunrise and close them at dusk.',
  },
  {
    id: 'rain-leak-detector',
    requiresAny: ['npn-transistor', 'buzzer', 'led', 'battery'],
    title: 'Under-Sink Water Leak Detector',
    description:
      'Let tiny moisture conductivity at the 2N2222 Base switch on a loud buzzer and warning LED from a 9V battery.',
  },
  {
    id: 'desk-pomodoro',
    requiresAny: ['led', 'arduino-uno', 'push-button'],
    title: 'Study Focus Pomodoro Beacon',
    description:
      'Count 25-minute focus sessions on the Uno, dimming an indicator LED with PWM and logging session stats to Serial.',
  },
  {
    id: 'solar-tracker',
    requiresAny: ['servo', 'potentiometer', 'arduino-uno'],
    title: 'Mini Solar Panel Sun Tracker',
    description:
      'Compare two light-sensor dividers on A0 and A1 and steer an SG90 servo toward the brightest angle.',
  },
];

/**
 * Generates fresh, non-repeating real-world project ideas tailored to the parts currently on canvas.
 */
export function generateFreshProjectIdeas(
  snapshot: Readonly<MentorCircuitSnapshot>,
  alreadySuggestedTitles: Set<string>
): ProjectIdeaSet {
  const partIds = new Set(snapshot.parts.map((p) => p.partId));
  const partListText =
    snapshot.parts.length > 0
      ? snapshot.parts.map((p) => p.name).slice(0, 4).join(', ')
      : 'your starter workspace';

  // Score ideas by overlap with current canvas parts and exclude already suggested ones
  const scored = IDEA_POOL.filter((idea) => !alreadySuggestedTitles.has(idea.title)).map(
    (idea) => {
      const matches = idea.requiresAny.filter((req) => partIds.has(req)).length;
      return { idea, matches };
    }
  );

  // If user asked so many times the pool ran dry, wrap around cleanly
  const pool =
    scored.length >= 3
      ? scored
      : IDEA_POOL.map((idea) => ({
          idea,
          matches: idea.requiresAny.filter((req) => partIds.has(req)).length,
        }));

  pool.sort((a, b) => b.matches - a.matches);
  const picked = pool.slice(0, 3).map((item) => {
    alreadySuggestedTitles.add(item.idea.title);
    return `${item.idea.title}: ${item.idea.description}`;
  });

  return {
    headline:
      snapshot.parts.length > 0
        ? `Here are 3 fresh real-world upgrades using ${partListText}:`
        : 'Here are 3 real-world projects you can build right here in CircuitForge:',
    ideas: picked,
  };
}
