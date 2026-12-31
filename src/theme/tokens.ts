import { Platform } from 'react-native';

export const colors = {
  // Warm sunlit paper canvas & surfaces
  bg: '#FAF7F2',
  bgElevated: '#F3EFE6',
  surface: '#FFFFFF',
  surfaceWarm: '#FFFDF9',
  border: '#E8E1D3',
  borderStrong: '#D5CBB7',

  // Text hierarchy
  ink: '#1C2426',
  inkSoft: '#49565A',
  inkMuted: '#728084',

  // Primary brand: Deep Eucalyptus Teal
  teal: '#0D7A6E',
  tealDark: '#095950',
  tealLight: '#E3F4F1',
  tealMid: '#249A8D',

  // Secondary: Wattle Gold
  gold: '#F0A500',
  goldDark: '#C28200',
  goldLight: '#FFF5DA',
  goldText: '#8A5B00',

  // Semantic feedback
  success: '#1D9A5F',
  successDark: '#147246',
  successLight: '#E5F7EE',
  error: '#D94B57',
  errorDark: '#AA313B',
  errorLight: '#FDECEE',
  warning: '#C96A14',
  warningLight: '#FFF3E6',

  // Domain color palette (high contrast & joyful)
  reading: '#1E64D8',
  readingDark: '#1447A0',
  readingLight: '#EAF2FF',

  conventions: '#D6455D',
  conventionsDark: '#A32D41',
  conventionsLight: '#FDEEF1',

  numeracy: '#0D7A6E',
  numeracyDark: '#095950',
  numeracyLight: '#E3F4F1',

  writing: '#C96A14',
  writingDark: '#964B09',
  writingLight: '#FFF3E6',

  // Proficiency levels (official NAPLAN reporting scale)
  exceeding: '#0D7A6E',
  exceedingBg: '#E3F4F1',
  strong: '#1E64D8',
  strongBg: '#EAF2FF',
  developing: '#B86E00',
  developingBg: '#FFF4D8',
  support: '#C2414D',
  supportBg: '#FDECEE',
} as const;

export const fonts = {
  display: 'Fredoka_700Bold',
  displaySemi: 'Fredoka_600SemiBold',
  displayMed: 'Fredoka_500Medium',
  body: 'Nunito_400Regular',
  bodySemi: 'Nunito_600SemiBold',
  bodyBold: 'Nunito_700Bold',
  bodyExtra: 'Nunito_800ExtraBold',
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  }),
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const shadows = {
  card: Platform.select({
    web: {
      boxShadow: '0 4px 14px rgba(28, 36, 38, 0.05), 0 1px 2px rgba(28, 36, 38, 0.04)',
    } as any,
    default: {
      shadowColor: '#1C2426',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
  }),
  floating: Platform.select({
    web: {
      boxShadow: '0 10px 30px rgba(28, 36, 38, 0.12)',
    } as any,
    default: {
      shadowColor: '#1C2426',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 16,
      elevation: 8,
    },
  }),
} as const;

export const MAX_CONTENT_WIDTH = 780;

export type PaperTintId = 'white' | 'blue' | 'lilac' | 'green' | 'yellow';

export interface PaperTintPreset {
  id: PaperTintId;
  label: string;
  surface: string;
  canvas: string;
  border: string;
  ink: string;
  inkSoft: string;
  swatch: string;
}

/**
 * Official ACARA NAPLAN Online accessibility colour themes (WCAG 2.0 AA),
 * pairing dark high-contrast ink with five low-glare background tints.
 */
export const paperTints: Record<PaperTintId, PaperTintPreset> = {
  white: {
    id: 'white',
    label: 'Warm White',
    surface: '#FFFFFF',
    canvas: '#FAF7F2',
    border: '#E8E1D3',
    ink: '#1C2426',
    inkSoft: '#49565A',
    swatch: '#FFFFFF',
  },
  blue: {
    id: 'blue',
    label: 'Soft Blue',
    surface: '#EBF3FF',
    canvas: '#E2ECFC',
    border: '#C4D7F5',
    ink: '#11181A',
    inkSoft: '#2E4057',
    swatch: '#D8E8FF',
  },
  lilac: {
    id: 'lilac',
    label: 'Soft Lilac',
    surface: '#F3EEFF',
    canvas: '#EAE2FC',
    border: '#D5C7F2',
    ink: '#11181A',
    inkSoft: '#3D315B',
    swatch: '#E6DCFF',
  },
  green: {
    id: 'green',
    label: 'Soft Green',
    surface: '#EAF6EE',
    canvas: '#DFEFE5',
    border: '#BDDFC9',
    ink: '#11181A',
    inkSoft: '#244735',
    swatch: '#D4EEDF',
  },
  yellow: {
    id: 'yellow',
    label: 'Soft Yellow',
    surface: '#FFFBE6',
    canvas: '#FAF3D2',
    border: '#E8DCAA',
    ink: '#11181A',
    inkSoft: '#4D421B',
    swatch: '#FFF3BF',
  },
};

export const layout = {
  maxContentWidth: MAX_CONTENT_WIDTH,
  readingMeasureMax: 660,
  splitBreakpoint: 768,
  minTapTarget: 48,
  optionGap: 12,
} as const;

export const typography = {
  displayLg: {
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.2,
  },
  displayMd: {
    fontFamily: fonts.displaySemi,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.1,
  },
  heading: {
    fontFamily: fonts.bodyExtra,
    fontSize: 18,
    lineHeight: 25,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
  },
  bodyReading: {
    fontFamily: fonts.body,
    fontSize: 17,
    lineHeight: 27,
  },
  label: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: fonts.bodySemi,
    fontSize: 12.5,
    lineHeight: 18,
  },
  tabular: {
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
} as const;

/**
 * Motion tokens following Emil Kowalski's design engineering rules:
 * - Strong ease-out for entrances/exits, ease-in-out for on-screen movement
 * - UI transitions stay <= 260ms; entrances never start at scale(0)
 */
export const motion = {
  bezier: {
    easeOut: [0.23, 1, 0.32, 1] as const,
    easeInOut: [0.77, 0, 0.175, 1] as const,
    easeDrawer: [0.32, 0.72, 0, 1] as const,
  },
  duration: {
    press: 120,
    popover: 160,
    dropdown: 200,
    card: 220,
    modal: 260,
    exitFast: 180,
  },
  scale: {
    press: 0.97,
    enter: 0.96,
  },
  spring: {
    tactile: { speed: 32, bounciness: 5 },
    gentle: { speed: 22, bounciness: 4 },
  },
} as const;

export const focusRing = Platform.select({
  web: {
    outlineWidth: 2,
    outlineStyle: 'solid',
    outlineColor: colors.tealDark,
    outlineOffset: 2,
  } as any,
  default: {},
});
