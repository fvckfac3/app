// BOND App Theme - Based on PRD Design Tokens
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
  card: 16,
  button: 8,
  small: 4,
};

export const shadows = {
  card: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 5,
  },
};