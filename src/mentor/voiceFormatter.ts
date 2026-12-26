const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen',
];

const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

export function integerToWords(n: number): string {
  const num = Math.round(n);
  if (num < 0) return `minus ${integerToWords(Math.abs(num))}`;
  if (num < 20) return ONES[num] ?? String(num);
  if (num < 100) {
    const t = Math.floor(num / 10);
    const r = num % 10;
    return r === 0 ? TENS[t] : `${TENS[t]} ${ONES[r]}`;
  }
  if (num < 1000) {
    const h = Math.floor(num / 100);
    const r = num % 100;
    return r === 0 ? `${ONES[h]} hundred` : `${ONES[h]} hundred ${integerToWords(r)}`;
  }
  if (num < 1_000_000) {
    const k = Math.floor(num / 1000);
    const r = num % 1000;
    return r === 0 ? `${integerToWords(k)} thousand` : `${integerToWords(k)} thousand ${integerToWords(r)}`;
  }
  return String(num);
}

export function spokenNumberPhrase(rawNumStr: string): string {
  const val = Number(rawNumStr);
  if (!Number.isFinite(val)) return rawNumStr;

  const roundedInt = Math.round(val);
  // Large values or nearly whole values read cleanly as "about twenty one"
  if (Math.abs(val - roundedInt) < 0.15 || val >= 15) {
    const prefix = Math.abs(val - roundedInt) > 0.01 ? 'about ' : '';
    return `${prefix}${integerToWords(roundedInt)}`;
  }

  // Keep 1 decimal place cleanly ("three point three")
  const oneDec = Number(val.toFixed(1));
  const whole = Math.trunc(oneDec);
  const frac = Math.round(Math.abs(oneDec - whole) * 10);
  if (frac === 0) return integerToWords(whole);
  return `${integerToWords(whole)} point ${ONES[frac] ?? String(frac)}`;
}

/**
 * Converts Sparky's markdown/symbol-rich replies into short, natural spoken English.
 * Strips fenced code blocks, inline code symbols, markdown syntax, and long technical strings.
 */
export function formatForSpeech(rawText: string, maxSentences = 3): string {
  if (!rawText) return '';

  let text = rawText;

  // Replace fenced code blocks instead of reading code aloud
  text = text.replace(/```[\s\S]*?```/g, ' I put the code in the editor for you. ');

  // Remove markdown headers, emphasis, and links while keeping readable labels
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  text = text.replace(/[*_~`#>]+/g, ' ');
  text = text.replace(/[•·|]/g, ', ');

  // Strip LaTeX wrappers if present
  text = text.replace(/\$\$?([^$]+)\$\$?/g, ' $1 ');

  // Spoken unit expansions with natural number phrasing
  text = text.replace(/(\d+(?:\.\d+)?)\s*(?:mA|milliamps?)\b/gi, (_, num: string) => {
    const phrase = spokenNumberPhrase(num);
    return `${phrase} milliamps`;
  });
  text = text.replace(/(\d+(?:\.\d+)?)\s*(?:µA|uA|microamps?)\b/gi, (_, num: string) => {
    const phrase = spokenNumberPhrase(num);
    return `${phrase} microamps`;
  });
  text = text.replace(/(\d+(?:\.\d+)?)\s*(?:mW|milliwatts?)\b/gi, (_, num: string) => {
    const phrase = spokenNumberPhrase(num);
    return `${phrase} milliwatts`;
  });
  text = text.replace(/(\d+(?:\.\d+)?)\s*(?:kΩ|kohm(?:s)?\b)/gi, (_, num: string) => {
    const phrase = spokenNumberPhrase(num);
    return `${phrase} kilo ohms`;
  });
  text = text.replace(/(\d+(?:\.\d+)?)\s*(?:Ω|ohm(?:s)?\b)/gi, (_, num: string) => {
    const phrase = spokenNumberPhrase(num);
    return `${phrase} ohms`;
  });
  text = text.replace(/(\d+(?:\.\d+)?)\s*(?:V|volts?)\b/g, (_, num: string) => {
    const phrase = spokenNumberPhrase(num);
    return `${phrase} volts`;
  });
  text = text.replace(/(\d+(?:\.\d+)?)\s*°\s*C\b/gi, (_, num: string) => {
    const phrase = spokenNumberPhrase(num);
    return `${phrase} degrees Celsius`;
  });

  // Replace remaining loose symbols and collapse whitespace
  text = text
    .replace(/≈/g, 'about ')
    .replace(/[→⇒]/g, ' to ')
    .replace(/[:;()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Keep only the first maxSentences crisp sentences and cap length politely
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);

  const limited = sentences.slice(0, maxSentences).join(' ');
  if (limited.length <= 260) return limited;
  const clipped = limited.slice(0, 255).replace(/\s+\S*$/, '');
  return `${clipped}.`;
}

export interface SimpleVoiceInfo {
  voiceURI: string;
  name: string;
  lang: string;
  localService?: boolean;
}

/**
 * Selects the most natural-sounding English voice installed on the user's device.
 */
export function pickPreferredEnglishVoice<T extends SimpleVoiceInfo>(voices: T[]): T | null {
  if (!voices || voices.length === 0) return null;

  const scoreVoice = (v: T): number => {
    const lang = (v.lang || '').toLowerCase();
    const name = (v.name || '').toLowerCase();
    let score = 0;

    if (lang.startsWith('en-us') || lang.startsWith('en-gb')) score += 40;
    else if (lang.startsWith('en')) score += 30;
    else score -= 50;

    if (/natural|neural|online|enhanced|premium|aria|jenny|guy|samantha|ava|serena|daniel/.test(name)) {
      score += 35;
    }
    if (/google us english|google uk english/.test(name)) {
      score += 30;
    }
    if (/microsoft/.test(name) && /natural|aria|jenny|guy|zira|david/.test(name)) {
      score += 20;
    }
    if (/espeak|festival|robot/.test(name)) {
      score -= 25;
    }
    return score;
  };

  return [...voices].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ?? null;
}
