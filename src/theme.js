// Single source of truth for visual tokens shared by the web canvas
// (SlideCanvas.jsx) and the native PPTX exporter (utils/exportPpt.js).
//
// Hex values include the '#' prefix for CSS. The pptxColor() helper
// strips the prefix for pptxgenjs, which expects bare hex.

export const theme = {
  colors: {
    bgDark: '#0F172A',
    bgCard: '#1E293B',
    surface: '#FFFFFF',
    surfaceMuted: '#F1F5F9',

    accent: '#6366F1',
    accentSoft: '#A855F7',
    accentWarm: '#EC4899',

    title: '#F8FAFC',
    titleOnLight: '#0F172A',
    body: '#CBD5E1',
    bodyOnLight: '#475569',
    muted: '#64748B',
    mutedSoft: '#94A3B8',
    border: '#E2E8F0',

    success: '#10B981',
    danger: '#EF4444',
    warn: '#F59E0B',
    info: '#3B82F6',

    accentCycle: ['#6366F1', '#EC4899', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6'],
  },

  fonts: {
    sans: 'Calibri',
    mono: "'JetBrains Mono', monospace",
  },

  size: {
    h1: 36,
    h2: 28,
    h3: 20,
    body: 16,
    small: 12,
    micro: 10,
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },

  radius: {
    sm: 4,
    md: 8,
    lg: 16,
    xl: 24,
  },

  shadow: {
    card: '0 8px 24px rgba(0,0,0,0.08)',
    cardSoft: '0 4px 12px rgba(0,0,0,0.04)',
    elevated: '0 8px 40px rgba(0,0,0,0.08)',
  },
};

export const pptxColor = (hex) => (hex || '').replace(/^#/, '');

// Parse a CSS color or gradient string and return the first solid hex,
// for use as a PPTX background where gradients aren't supported natively.
export const firstSolidColor = (value, fallback = theme.colors.surface) => {
  if (!value) return fallback;
  const match = String(value).match(/#([0-9a-fA-F]{3,8})/);
  return match ? `#${match[1]}` : value.startsWith('#') ? value : fallback;
};
