// BOND App Theme - Enhanced with Modern UI/UX
export const colors = {
  primary: '#3D1A4F',      // Deep Plum - Headings, primary buttons
  accent: '#C2607A',       // Rose - CTAs, highlights
  blush: '#F4C6CC',        // Blush - Backgrounds, cards
  gold: '#C9933C',         // Gold - Achievement badges
  teal: '#1E8C8C',         // Teal - Positive insights
  white: '#FFFFFF',
  black: '#000000',
  gray: '#6B7280',
  lightGray: '#E5E7EB',
  background: '#FAFAFA',
  error: '#EF4444',
  success: '#10B981',
};

export const fonts = {
  heading: 'System',  // Will use Playfair Display when available
  body: 'System',     // Will use Inter when available
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  card: 20,
  button: 12,
  small: 8,
  round: 999,
};

export const shadows = {
  card: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  button: {
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  soft: {
    shadowColor: colors.gray,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
};