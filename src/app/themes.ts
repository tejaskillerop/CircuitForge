export type BackdropId =
  | 'dark-glass'
  | 'midnight-blue'
  | 'cyberpunk-neon'
  | 'clean-light'
  | 'sunset-clouds'
  | 'dreamy-horizon'
  | 'calm-graphite'
  | 'spatial-mist'
  | 'amber-studio'
  | 'ultraviolet-glass'
  | 'orion-mars';

export interface BackdropTheme {
  id: BackdropId;
  name: string;
  tagline: string;
  isDark: boolean;
  featured?: boolean;
  /** CSS background layers creating the full-bleed atmospheric backdrop */
  backgroundStyle: string;
  /** Optional CSS variable overrides so panels, canvas, popovers & accents match the theme */
  cssVars?: Record<string, string>;
  /** Ambient glowing orbs rendered behind the glass panels */
  orbs: Array<{
    color: string;
    size: string;
    top?: string;
    bottom?: string;
    left?: string;
    right?: string;
  }>;
}

export const BACKDROP_THEMES: Record<BackdropId, BackdropTheme> = {
  'dark-glass': {
    id: 'dark-glass',
    name: 'Dark Glass',
    tagline: 'Refined dark obsidian glass with warm orange glow',
    isDark: true,
    featured: true,
    backgroundStyle:
      'radial-gradient(circle at 24% 16%, #241b1b 0%, #141822 50%, #090b10 100%)',
    cssVars: {
      '--glass-bg': 'rgba(18, 22, 32, 0.72)',
      '--glass-bg-elevated': 'rgba(26, 31, 45, 0.84)',
      '--glass-border': 'rgba(255, 255, 255, 0.16)',
      '--popover-bg': 'rgba(14, 18, 28, 0.96)',
      '--popover-border': 'rgba(255, 255, 255, 0.22)',
      '--canvas-surface': 'rgba(14, 18, 27, 0.82)',
    },
    orbs: [
      { color: 'rgba(255, 116, 46, 0.22)', size: '44vw', top: '-12%', left: '10%' },
      { color: 'rgba(255, 82, 79, 0.14)', size: '38vw', bottom: '-14%', right: '8%' },
      { color: 'rgba(20, 184, 166, 0.12)', size: '36vw', bottom: '12%', left: '-8%' },
    ],
  },
  'midnight-blue': {
    id: 'midnight-blue',
    name: 'Midnight Blue',
    tagline: 'Professional cobalt slate with crisp electric azure glass',
    isDark: true,
    featured: true,
    backgroundStyle:
      'linear-gradient(145deg, #07132b 0%, #0d2149 48%, #091734 80%, #040b1a 100%)',
    cssVars: {
      '--glass-bg': 'rgba(10, 23, 52, 0.70)',
      '--glass-bg-elevated': 'rgba(14, 31, 68, 0.84)',
      '--glass-border': 'rgba(96, 165, 250, 0.28)',
      '--glass-highlight': 'rgba(147, 197, 253, 0.28)',
      '--popover-bg': 'rgba(8, 19, 44, 0.96)',
      '--popover-border': 'rgba(96, 165, 250, 0.38)',
      '--canvas-surface': 'rgba(7, 16, 38, 0.84)',
      '--canvas-grid-dot': 'rgba(147, 197, 253, 0.20)',
      '--pill-bg': 'rgba(30, 58, 138, 0.30)',
      '--pill-hover': 'rgba(37, 99, 235, 0.42)',
      '--accent-gradient': 'linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)',
      '--accent-glow': '0 8px 28px -3px rgba(56, 189, 248, 0.50)',
    },
    orbs: [
      { color: 'rgba(37, 99, 235, 0.34)', size: '48vw', top: '-14%', left: '8%' },
      { color: 'rgba(56, 189, 248, 0.22)', size: '40vw', bottom: '-12%', right: '6%' },
      { color: 'rgba(79, 70, 229, 0.22)', size: '38vw', top: '28%', right: '18%' },
    ],
  },
  'cyberpunk-neon': {
    id: 'cyberpunk-neon',
    name: 'Cyberpunk Neon',
    tagline: 'Vibrant cyan & neon magenta luminescence over obsidian',
    isDark: true,
    featured: true,
    backgroundStyle:
      'radial-gradient(circle at 76% 18%, #2c0b3a 0%, #140826 45%, #060916 100%)',
    cssVars: {
      '--glass-bg': 'rgba(16, 10, 34, 0.74)',
      '--glass-bg-elevated': 'rgba(24, 14, 48, 0.86)',
      '--glass-border': 'rgba(34, 211, 238, 0.36)',
      '--glass-highlight': 'rgba(244, 114, 182, 0.32)',
      '--popover-bg': 'rgba(12, 7, 28, 0.96)',
      '--popover-border': 'rgba(34, 211, 238, 0.50)',
      '--canvas-surface': 'rgba(9, 7, 22, 0.86)',
      '--canvas-grid-dot': 'rgba(34, 211, 238, 0.22)',
      '--pill-bg': 'rgba(88, 28, 135, 0.28)',
      '--pill-hover': 'rgba(6, 182, 212, 0.30)',
      '--accent-gradient': 'linear-gradient(135deg, #ec4899 0%, #06b6d4 100%)',
      '--accent-glow': '0 8px 30px -2px rgba(236, 72, 153, 0.58)',
    },
    orbs: [
      { color: 'rgba(236, 72, 153, 0.32)', size: '46vw', top: '-12%', right: '8%' },
      { color: 'rgba(6, 182, 212, 0.28)', size: '44vw', bottom: '-14%', left: '-6%' },
      { color: 'rgba(168, 85, 247, 0.22)', size: '36vw', top: '34%', left: '16%' },
    ],
  },
  'clean-light': {
    id: 'clean-light',
    name: 'Clean Light',
    tagline: 'Minimal daylight studio surface with crisp high-contrast UI',
    isDark: false,
    featured: true,
    backgroundStyle:
      'linear-gradient(150deg, #f8fafc 0%, #e2e8f0 52%, #f1f5f9 100%)',
    cssVars: {
      '--glass-bg': 'rgba(255, 255, 255, 0.80)',
      '--glass-bg-elevated': 'rgba(255, 255, 255, 0.92)',
      '--glass-border': 'rgba(15, 23, 42, 0.13)',
      '--glass-highlight': 'rgba(255, 255, 255, 0.98)',
      '--glass-shadow': '0 20px 50px -14px rgba(15, 23, 42, 0.12), 0 6px 18px -6px rgba(15, 23, 42, 0.08)',
      '--popover-bg': 'rgba(255, 255, 255, 0.97)',
      '--popover-border': 'rgba(15, 23, 42, 0.16)',
      '--canvas-surface': 'rgba(255, 255, 255, 0.90)',
      '--canvas-grid-dot': 'rgba(15, 23, 42, 0.16)',
      '--text-primary': '#0f172a',
      '--text-secondary': '#334155',
      '--text-muted': '#64748b',
      '--pill-bg': 'rgba(241, 245, 249, 0.92)',
      '--pill-hover': 'rgba(226, 232, 240, 0.98)',
      '--accent-gradient': 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
      '--accent-glow': '0 8px 24px -4px rgba(249, 115, 22, 0.40)',
    },
    orbs: [
      { color: 'rgba(56, 189, 248, 0.16)', size: '48vw', top: '-14%', right: '6%' },
      { color: 'rgba(251, 146, 60, 0.12)', size: '44vw', bottom: '-12%', left: '-6%' },
      { color: 'rgba(148, 163, 184, 0.18)', size: '40vw', bottom: '18%', right: '20%' },
    ],
  },
  'sunset-clouds': {
    id: 'sunset-clouds',
    name: 'Sunset Clouds',
    tagline: 'Coral, peach & dusty pink with teal shadows',
    isDark: false,
    backgroundStyle:
      'linear-gradient(145deg, #f9b49b 0%, #f48c8a 28%, #d9829d 56%, #6e879b 84%, #3c6978 100%)',
    orbs: [
      { color: 'rgba(255, 196, 148, 0.78)', size: '58vw', top: '-12%', left: '-10%' },
      { color: 'rgba(255, 122, 118, 0.65)', size: '48vw', top: '18%', right: '-8%' },
      { color: 'rgba(56, 134, 145, 0.55)', size: '52vw', bottom: '-18%', left: '22%' },
    ],
  },
  'dreamy-horizon': {
    id: 'dreamy-horizon',
    name: 'Dreamy Horizon',
    tagline: 'Soft apricot mist, rose quartz & twilight sky',
    isDark: false,
    backgroundStyle:
      'linear-gradient(155deg, #fde2c8 0%, #f6b5ac 35%, #d6a4c9 68%, #8594ba 100%)',
    orbs: [
      { color: 'rgba(255, 224, 178, 0.8)', size: '54vw', top: '-15%', right: '10%' },
      { color: 'rgba(244, 152, 168, 0.55)', size: '46vw', bottom: '-10%', left: '-8%' },
      { color: 'rgba(130, 170, 200, 0.45)', size: '42vw', bottom: '15%', right: '-6%' },
    ],
  },
  'calm-graphite': {
    id: 'calm-graphite',
    name: 'Calm Graphite',
    tagline: 'Deep graphite slate with warm orange core glow',
    isDark: true,
    backgroundStyle:
      'radial-gradient(circle at 22% 18%, #261d1c 0%, #151822 48%, #0b0d13 100%)',
    orbs: [
      { color: 'rgba(255, 116, 46, 0.24)', size: '44vw', top: '-12%', left: '12%' },
      { color: 'rgba(255, 82, 79, 0.16)', size: '38vw', bottom: '-14%', right: '6%' },
      { color: 'rgba(20, 184, 166, 0.12)', size: '36vw', bottom: '12%', left: '-8%' },
    ],
  },
  'spatial-mist': {
    id: 'spatial-mist',
    name: 'Spatial Mist',
    tagline: 'Warm architectural taupe, daylight silver & soft glass haze',
    isDark: false,
    backgroundStyle:
      'linear-gradient(135deg, #d8d4cf 0%, #b8b0a7 38%, #8f8880 72%, #c9ced2 100%)',
    orbs: [
      { color: 'rgba(255, 244, 232, 0.72)', size: '54vw', top: '-14%', left: '-8%' },
      { color: 'rgba(220, 232, 242, 0.65)', size: '48vw', top: '12%', right: '-10%' },
      { color: 'rgba(110, 102, 94, 0.42)', size: '50vw', bottom: '-16%', left: '24%' },
    ],
  },
  'amber-studio': {
    id: 'amber-studio',
    name: 'Amber Studio',
    tagline: 'Warm peach studio keylight fading into obsidian charcoal',
    isDark: true,
    backgroundStyle:
      'radial-gradient(circle at 14% 12%, #c48863 0%, #5c4b44 36%, #1f1e22 72%, #111114 100%)',
    orbs: [
      { color: 'rgba(255, 194, 146, 0.44)', size: '48vw', top: '-16%', left: '-8%' },
      { color: 'rgba(234, 88, 12, 0.2)', size: '38vw', top: '20%', right: '14%' },
      { color: 'rgba(17, 17, 20, 0.55)', size: '52vw', bottom: '-18%', right: '-10%' },
    ],
  },
  'ultraviolet-glass': {
    id: 'ultraviolet-glass',
    name: 'Ultraviolet Glass',
    tagline: 'Obsidian void with electric violet & orchid luminescence',
    isDark: true,
    backgroundStyle:
      'radial-gradient(circle at 72% 28%, #2e1554 0%, #140b24 46%, #07050c 100%)',
    orbs: [
      { color: 'rgba(168, 85, 247, 0.32)', size: '46vw', top: '-10%', right: '8%' },
      { color: 'rgba(99, 102, 241, 0.24)', size: '44vw', bottom: '-14%', left: '-6%' },
      { color: 'rgba(216, 180, 254, 0.16)', size: '36vw', top: '34%', left: '18%' },
    ],
  },
  'orion-mars': {
    id: 'orion-mars',
    name: 'Orion Mars',
    tagline: 'Aerospace sage mint & Martian tangerine over basalt',
    isDark: false,
    backgroundStyle:
      'linear-gradient(140deg, #dce8de 0%, #bcd0c1 42%, #8ca195 72%, #d86e44 100%)',
    orbs: [
      { color: 'rgba(240, 90, 40, 0.52)', size: '48vw', bottom: '-12%', right: '-6%' },
      { color: 'rgba(226, 242, 230, 0.78)', size: '52vw', top: '-14%', left: '-8%' },
      { color: 'rgba(36, 44, 42, 0.34)', size: '40vw', top: '24%', right: '18%' },
    ],
  },
};

export const BACKDROP_LIST: BackdropTheme[] = Object.values(BACKDROP_THEMES);
