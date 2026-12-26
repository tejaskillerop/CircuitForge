import {
  formatResistanceLabel,
  getResistorBandDetails,
  ResistorBandDetail,
} from '@/parts/definitions/resistor';

export interface ResistorQuizQuestion {
  id: string;
  ohms: number;
  tolerancePct: number;
  bands: ResistorBandDetail[];
  options: number[];
  correctIndex: number;
  explanation: string;
}

export interface CurrentGuessQuestion {
  id: string;
  supplyV: number;
  ledColor: 'Red' | 'Blue' | 'None';
  ledVf: number;
  resistorOhms: number;
  correctMa: number;
  options: number[];
  correctIndex: number;
  explanation: string;
}

export interface BugHuntQuestion {
  id: string;
  title: string;
  scenario: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const QUIZ_RESISTOR_POOL = [10, 47, 100, 220, 330, 470, 680, 1000, 2200, 4700, 10_000, 47_000, 100_000];

function pickDifferentIndices(correct: number, pool: number[], count = 3): number[] {
  const wrong = pool.filter((v) => v !== correct);
  const picked: number[] = [];
  let cursor = Math.floor(Math.random() * wrong.length);
  while (picked.length < count && wrong.length > 0) {
    const val = wrong[cursor % wrong.length];
    if (!picked.includes(val)) picked.push(val);
    cursor += 3;
  }
  return picked;
}

function shuffleWithCorrect<T>(items: T[], correctItem: T): { list: T[]; correctIndex: number } {
  const combined = [...items];
  const insertAt = Math.floor(Math.random() * (combined.length + 1));
  combined.splice(insertAt, 0, correctItem);
  return { list: combined, correctIndex: insertAt };
}

export function generateResistorQuizQuestion(): ResistorQuizQuestion {
  const ohms = QUIZ_RESISTOR_POOL[Math.floor(Math.random() * QUIZ_RESISTOR_POOL.length)];
  const bands = getResistorBandDetails(ohms, 5, 4);
  const wrong = pickDifferentIndices(ohms, QUIZ_RESISTOR_POOL, 3);
  const { list, correctIndex } = shuffleWithCorrect(wrong, ohms);

  return {
    id: `rq_${Date.now()}_${ohms}`,
    ohms,
    tolerancePct: 5,
    bands,
    options: list,
    correctIndex,
    explanation: `${bands[0].colorName} (${bands[0].meaning}) · ${bands[1].colorName} (${bands[1].meaning}) × ${bands[2].meaning.replace('×', '')} = ${formatResistanceLabel(ohms)} ±5%.`,
  };
}

export function generateCurrentGuessQuestion(): CurrentGuessQuestion {
  const combos: Array<{ supplyV: number; ledColor: 'Red' | 'Blue' | 'None'; ledVf: number; r: number }> = [
    { supplyV: 9, ledColor: 'Red', ledVf: 2.0, r: 330 },
    { supplyV: 5, ledColor: 'Red', ledVf: 2.0, r: 220 },
    { supplyV: 5, ledColor: 'Blue', ledVf: 3.0, r: 100 },
    { supplyV: 9, ledColor: 'None', ledVf: 0, r: 1000 },
    { supplyV: 12, ledColor: 'Red', ledVf: 2.0, r: 1000 },
    { supplyV: 5, ledColor: 'None', ledVf: 0, r: 470 },
  ];
  const c = combos[Math.floor(Math.random() * combos.length)];
  const correctMa = Math.round(((c.supplyV - c.ledVf) / c.r) * 1000);
  const distractors = [
    Math.max(1, Math.round(correctMa * 0.5)),
    Math.max(2, Math.round(correctMa * 1.8)),
    Math.max(3, Math.round(correctMa + 25)),
  ];
  const { list, correctIndex } = shuffleWithCorrect(distractors, correctMa);
  const dropNote = c.ledVf > 0 ? `(${c.supplyV}V − ${c.ledVf}V LED)` : `${c.supplyV}V`;

  return {
    id: `cg_${Date.now()}_${correctMa}`,
    supplyV: c.supplyV,
    ledColor: c.ledColor,
    ledVf: c.ledVf,
    resistorOhms: c.r,
    correctMa,
    options: list,
    correctIndex,
    explanation: `Ohm's Law: I = ${dropNote} / ${formatResistanceLabel(c.r)} ≈ ${correctMa} mA.`,
  };
}

const BUG_HUNT_POOL: Omit<BugHuntQuestion, 'id'>[] = [
  {
    title: 'Mystery Burned LED',
    scenario: 'A student wires a 9V battery + pin directly to a Red LED anode, and cathode straight to GND.',
    options: [
      'Missing current-limiting resistor (add 330Ω in series)',
      'Battery needs to be flipped backwards',
      'LED needs an inductor instead of wires',
      'Nothing is wrong; 9V is fine for LEDs',
    ],
    correctIndex: 0,
    explanation: 'Without a resistor, current shoots past 200 mA and pops the LED. A 330Ω resistor keeps it near 21 mA.',
  },
  {
    title: 'Silent ESP32 Danger',
    scenario: 'A student connects Arduino 5V TX directly into an ESP32-CAM GPIO pin rated strictly at 3.3V.',
    options: [
      'Logic over-voltage hazard — 5V exceeds 3.3V pin limit',
      'ESP32 needs 12V on GPIO',
      'Missing a 10uF capacitor across RX/TX',
      'GPIO pins have no voltage limit',
    ],
    correctIndex: 0,
    explanation: 'ESP32 GPIOs are 3.3V only. Use a voltage divider (e.g. 1kΩ + 2kΩ) or level shifter!',
  },
  {
    title: 'Dead Motor & Dim Arduino',
    scenario: 'A 130 hobby DC motor is wired straight from Arduino Uno D9 to GND with no driver transistor.',
    options: [
      'Microcontroller pins max out ~40 mA — use L293D or MOSFET',
      'Swap D9 to A0 analog input',
      'Remove GND so current circulates faster',
      'Use a smaller LED in series with the motor',
    ],
    correctIndex: 0,
    explanation: 'DC motors draw 200–600 mA plus inductive spikes. Drive motors via a PN2222A/MOSFET or L293D H-bridge.',
  },
  {
    title: 'Circuit Shows 0V Everywhere',
    scenario: 'A battery and LED circuit has all positive wires attached, but never connects a Ground reference.',
    options: [
      'Circuit has an open return path / missing Ground (0V)',
      'Resistor value should be 0Ω',
      'Capacitor needs 100V rating',
      'Arduino needs higher baud rate',
    ],
    correctIndex: 0,
    explanation: 'Current only flows in a complete closed loop with a 0V Ground reference.',
  },
];

export function generateBugHuntQuestion(): BugHuntQuestion {
  const pick = BUG_HUNT_POOL[Math.floor(Math.random() * BUG_HUNT_POOL.length)];
  return {
    id: `bh_${Date.now()}_${pick.title}`,
    ...pick,
  };
}
