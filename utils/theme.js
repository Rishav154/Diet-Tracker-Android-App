// ── Theme System ──────────────────────────────────────────────────────────────
// Provides light and dark color palettes used throughout the app.

export const lightTheme = {
  mode: 'light',

  // Core surfaces
  background: '#F7F9FC',
  card: '#FFFFFF',
  cardDone: '#F2FBFA',
  cardDoneBorder: '#E0F2F1',

  // Text
  textPrimary: '#000000',
  textBody: '#1A1A2E',
  textSecondary: '#8E8E93',
  textTertiary: '#C0C0C8',
  textUnit: '#A0A0A8',

  // Accent
  accent: '#5E9BFF',
  accentLight: '#EBF2FF',

  // Semantic
  success: '#34C759',
  warning: '#FF9F0A',
  danger: '#FF6B6B',
  purple: '#BF5AF2',

  // Streak badge
  streakBg: '#FFF2F2',
  streakBorder: '#FFE0E0',
  streakText: '#FF6B6B',

  // Progress / bars
  progressTrack: '#E8EBF0',
  pickerBg: '#F0F2F5',
  pickerBtnBg: '#FFFFFF',

  // Checkbox
  checkboxUncheckedBg: '#FFFFFF',
  checkboxUncheckedBorder: '#D1D1D6',

  // Chart
  chartBg: '#FFFFFF',
  chartLine: '#F0F0F5',

  // Heatmap
  heatEmpty: '#E5E7EB',
  heatLow: '#A3E4B5',
  heatMid: '#68D386',
  heatHigh: '#34C759',

  // Day bar
  dayBarTrack: '#E8EBF0',

  // Tab bar
  tabBarBg: '#FFFFFF',
  tabBarActive: '#5E9BFF',
  tabBarInactive: '#C0C0C8',

  // Shadow
  shadowColor: '#000',

  // Modal overlay
  modalOverlay: 'rgba(0,0,0,0.35)',

  // Status bar
  statusBar: 'dark',
};

export const darkTheme = {
  mode: 'dark',

  // Core surfaces
  background: '#0B0B0F',
  card: '#1C1C1E',
  cardDone: '#162420',
  cardDoneBorder: '#1E3A2F',

  // Text
  textPrimary: '#FFFFFF',
  textBody: '#F5F5F7',
  textSecondary: '#A1A1AA',
  textTertiary: '#636366',
  textUnit: '#717179',

  // Accent
  accent: '#64B5F6',
  accentLight: '#1A2940',

  // Semantic
  success: '#32D74B',
  warning: '#FFD60A',
  danger: '#FF6961',
  purple: '#BF5AF2',

  // Streak badge
  streakBg: '#2C1B1B',
  streakBorder: '#3D2424',
  streakText: '#FF8A80',

  // Progress / bars
  progressTrack: '#2C2C2E',
  pickerBg: '#2C2C2E',
  pickerBtnBg: '#3A3A3C',

  // Checkbox
  checkboxUncheckedBg: '#2C2C2E',
  checkboxUncheckedBorder: '#48484A',

  // Chart
  chartBg: '#1C1C1E',
  chartLine: '#2C2C2E',

  // Heatmap
  heatEmpty: '#2C2C2E',
  heatLow: '#1B4332',
  heatMid: '#2D6A4F',
  heatHigh: '#32D74B',

  // Day bar
  dayBarTrack: '#2C2C2E',

  // Tab bar
  tabBarBg: '#1C1C1E',
  tabBarActive: '#64B5F6',
  tabBarInactive: '#636366',

  // Shadow
  shadowColor: '#000',

  // Modal overlay
  modalOverlay: 'rgba(0,0,0,0.6)',

  // Status bar
  statusBar: 'light',
};

// Keep legacy exports for backwards compat if needed
export const colors = {
  background: lightTheme.background,
  surface: lightTheme.card,
  accent: lightTheme.accent,
  accentLight: lightTheme.accentLight,
  textPrimary: lightTheme.textBody,
  textSecondary: lightTheme.textSecondary,
  border: lightTheme.progressTrack,
  success: lightTheme.success,
  warning: lightTheme.warning,
  danger: lightTheme.danger,
};

export const typography = {
  xs: 11,
  sm: 13,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 30,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 40,
};

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  full: 999,
};
