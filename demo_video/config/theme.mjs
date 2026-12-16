// Shared 3Blue1Brown-inspired design system for Team 8511 demo video (1920x1080)

export const WIDTH = 1920;
export const HEIGHT = 1080;

export const COLORS = {
  bg: '#0D1117',
  bgDeep: '#080B10',
  surface: '#161B22',
  surfaceBorder: '#2A313C',
  text: '#F0F6FC',
  textMuted: '#8B949E',
  textDim: '#484F58',
  blue: '#4FC3F7',       // Our speaker's voice / timbre
  blueSoft: 'rgba(79, 195, 247, 0.16)',
  gold: '#FFD54F',       // Native donor / spans to normalize
  goldSoft: 'rgba(255, 213, 79, 0.15)',
  green: '#66BB6A',      // Correct / our system
  greenSoft: 'rgba(102, 187, 106, 0.15)',
  red: '#EF5350',        // Error / hallucination
  redSoft: 'rgba(239, 83, 80, 0.16)',
  violet: '#B388FF',     // English / context model
  orange: '#FFAB40',     // Hindi / Tamil tokens
  slate: '#6E7681',      // Baselines / neutral
};

export const FONTS = {
  sans: "'Inter', 'Noto Sans Devanagari', 'Noto Sans Tamil', sans-serif",
  deva: "'Noto Sans Devanagari', 'Inter', sans-serif",
  tamil: "'Noto Sans Tamil', 'Inter', sans-serif",
  mono: "'Fira Code', 'DejaVu Sans Mono', monospace",
};

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, x) => clamp((x - a) / (b - a || 1e-6), 0, 1);

export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOutQuart = (t) => 1 - Math.pow(1 - clamp(t), 4);
export const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp(t);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export const prog = (t, start, dur, ease = easeOutCubic) =>
  ease(clamp((t - start) / (dur || 1e-6)));

export function hexToRgba(hex, alpha = 1) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
