import type { TextStyle } from 'react-native';

export const colors = {
  canvas: '#EEF1F6',
  surface: '#FFFFFF',
  ink: '#1B2A41',
  inkSoft: '#52617A',
  inkMuted: '#7B889D',
  border: '#D5DCE7',
  borderSoft: '#DCE2EC',
  borderStrong: '#CBD4E1',
  chip: '#CDECF4',
  chipMuted: '#8592A7',
  amber: '#FFB627',
  amberSoft: '#FFE2A3',
  amberMid: '#FFD98A',
  amberStrong: '#FFCC69',
  amberDeep: '#E39C0C',
  sky: '#A9DCEB',
  skySoft: '#BFE5F0',
  skyDeep: '#8FD0E2',
  skyStrong: '#7FBFD1',
  steel: '#C3CEDF',
  navyHover: '#3A4D6B',
  blue: '#2F6FDE',
  navyMuted: '#40526F',
  navy: '#2C3E5B',
} as const;

export type AppColor = keyof typeof colors;

export const darkColors = {
  canvas: colors.ink,
  surface: colors.navy,
  ink: colors.surface,
  inkSoft: colors.steel,
  inkMuted: colors.chipMuted,
  border: colors.navyHover,
  borderSoft: colors.navyHover,
  borderStrong: colors.navyMuted,
  chip: colors.navyHover,
  chipMuted: colors.steel,
  amber: colors.amber,
  amberSoft: colors.amberMid,
  amberMid: colors.amberStrong,
  amberStrong: colors.amber,
  amberDeep: colors.amber,
  sky: colors.skyStrong,
  skySoft: colors.skyDeep,
  skyDeep: colors.sky,
  skyStrong: colors.skySoft,
  steel: colors.navyMuted,
  navyHover: colors.navyMuted,
  blue: colors.skyDeep,
  navyMuted: colors.steel,
  navy: colors.navyHover,
} as const satisfies Record<AppColor, string>;

export type ThemeColors = typeof colors | typeof darkColors;

export type FontWeight = 400 | 600 | 700 | 800;
export type FontWidth = 100 | 112 | 116 | 120;

export const fontSize = {
  xs: 12,
  sm: 14,
  md: 15,
  base: 16,
  lg: 17,
  xl: 18,
  cta: 19,
  title: 20,
  card: 26,
  stat: 28,
  display: 32,
  hero: 38,
  overlayTitle: 44,
  countdownIntro: 64,
  timer: 84,
  result: 104,
  countdown: 340,
} as const;

export const fontWeight = {
  regular: 400,
  semibold: 600,
  bold: 700,
  extrabold: 800,
} as const;

export const fontWidth = {
  normal: 100,
  display: 112,
  overlay: 116,
  countdown: 120,
} as const;

export const fontFamily = 'Archivo';

export const fontStyle = (
  size: number,
  weight: FontWeight = 400,
  width: FontWidth = 100,
  extra?: TextStyle,
): TextStyle => ({
  fontFamily,
  fontSize: size,
  fontWeight: String(weight) as TextStyle['fontWeight'],
  fontVariationSettings: `'wght' ${weight}, 'wdth' ${width}`,
  ...extra,
});

export const tabular = { fontVariant: ['tabular-nums'] } as const satisfies TextStyle;

export const typography = {
  body: fontStyle(fontSize.base, 400),
  bodySemibold: fontStyle(fontSize.base, 600),
  bodyBold: fontStyle(fontSize.base, 700),
  label: fontStyle(fontSize.sm, 400),
  labelBold: fontStyle(fontSize.sm, 700),
  caption: fontStyle(fontSize.xs, 400),
  captionBold: fontStyle(fontSize.xs, 700),
  cta: fontStyle(fontSize.cta, 700, 100),
  title: fontStyle(fontSize.display, 700, 112, { letterSpacing: -0.02 }),
  cardTitle: fontStyle(fontSize.card, 700, 112, { letterSpacing: -0.01 }),
  stat: fontStyle(fontSize.stat, 700),
  result: fontStyle(fontSize.result, 700, 100, {
    letterSpacing: -0.04,
    lineHeight: Math.round(fontSize.result * 0.95),
    fontVariant: ['tabular-nums'],
  }),
  timer: fontStyle(fontSize.timer, 700, 100, {
    letterSpacing: -0.03,
    lineHeight: Math.round(fontSize.timer * 0.95),
    fontVariant: ['tabular-nums'],
  }),
  overlayTitle: fontStyle(fontSize.overlayTitle, 700, 116, { letterSpacing: -0.02 }),
  countdown: fontStyle(fontSize.countdown, 800, 120, {
    lineHeight: fontSize.countdown,
    fontVariant: ['tabular-nums'],
  }),
  countdownIntro: fontStyle(fontSize.countdownIntro, 700, 112, { letterSpacing: -0.02 }),
} as const;

export const spacing = {
  2: 2,
  4: 4,
  8: 8,
  10: 10,
  12: 12,
  14: 14,
  16: 16,
  20: 20,
  22: 22,
  24: 24,
  28: 28,
  30: 30,
  32: 32,
  44: 44,
  52: 52,
  56: 56,
  60: 60,
  76: 76,
} as const;

export const radii = {
  xs: 2,
  sm: 8,
  md: 12,
  lg: 14,
  pillSm: 18,
  pill: 22,
  card: 24,
  buttonSm: 26,
  button: 28,
  cta: 30,
  round: 38,
} as const;

export const geometry = {
  screenCompact: 390,
  screenLandscape: 844,
  tabBarHeight: 84,
  touchMin: 44,
  buttonHeight: 60,
  ringSize: 244,
  ringRadius: 116,
  ringStroke: 18,
  ringDasharray: 728.8,
} as const;

export const motion = {
  fast: 200,
  star: 250,
  normal: 300,
  phase: 400,
  starStagger: 30,
} as const;

export const phaseThemes = {
  work: {
    bg: colors.ink,
    panel: colors.navy,
    fg: colors.surface,
    muted: colors.steel,
  },
  warning: {
    bg: colors.amber,
    panel: colors.amberMid,
    fg: colors.ink,
    muted: colors.navyMuted,
  },
  rest: {
    bg: colors.sky,
    panel: colors.skySoft,
    fg: colors.ink,
    muted: colors.navyMuted,
  },
} as const;

export type PhaseName = keyof typeof phaseThemes;
export type PhaseTheme = (typeof phaseThemes)[PhaseName];

export const tokens = {
  colors,
  darkColors,
  fontSize,
  fontWeight,
  fontWidth,
  fontFamily,
  fontStyle,
  typography,
  spacing,
  radii,
  geometry,
  motion,
  phaseThemes,
} as const;
