export const primitiveColors = {
  neutral: {
    0: '#FFFFFF',
    50: '#F7F7F7',
    100: '#F2F2F2',
    150: '#EBEBEB',
    200: '#E5E5E5',
    300: '#D4D4D4',
    400: '#A3A3A3',
    500: '#858585',
    600: '#666666',
    700: '#4A4A4A',
    800: '#2A2D33',
    850: '#202226',
    900: '#191919',
    950: '#111214',
  },
  accent: {
    50: '#EDF0FF',
    100: '#DCE2FF',
    200: '#BAC5FD',
    400: '#7B93EC',
    500: '#5874DF',
    600: '#4A65D3',
    700: '#3B54B8',
  },
  green: {
    50: '#ECF8F1',
    500: '#238654',
    600: '#1C6E45',
    900: '#133122',
  },
  amber: {
    50: '#FFF6E8',
    500: '#B96A12',
    600: '#9A560B',
    900: '#332411',
  },
  red: {
    50: '#FDECEC',
    500: '#C93A3A',
    600: '#A82A2A',
    900: '#361618',
  },
  sky: {
    50: '#EEF6FF',
    500: '#256DB8',
    900: '#14263C',
  },
  rose: {
    50: '#FDF0F4',
    500: '#BF436E',
  },
  violet: {
    50: '#F3F0FF',
    500: '#6D56C9',
  },
} as const;

export type ProjectDotColorKey = 'amber' | 'emerald' | 'sky' | 'rose' | 'violet';

export const projectAccentPalette: Record<
  ProjectDotColorKey,
  { dot: string; softLight: string; softDark: string; textLight: string; textDark: string; label: string }
> = {
  violet: {
    dot: '#827098',
    softLight: '#eeeaf5',
    softDark: '#292531',
    textLight: '#5e4e73',
    textDark: '#b5a4cc',
    label: 'Muted Violet',
  },
  emerald: {
    dot: '#52765e',
    softLight: '#e5efe7',
    softDark: '#222e26',
    textLight: '#355440',
    textDark: '#8eb89b',
    label: 'Muted Emerald',
  },
  sky: {
    dot: '#557e99',
    softLight: '#e8f0f6',
    softDark: '#222c34',
    textLight: '#395a70',
    textDark: '#8fb8d4',
    label: 'Muted Sky',
  },
  amber: {
    dot: '#9d7936',
    softLight: '#f3ebd4',
    softDark: '#332d20',
    textLight: '#6f531f',
    textDark: '#d4b46a',
    label: 'Muted Amber',
  },
  rose: {
    dot: '#a36973',
    softLight: '#f5e9ea',
    softDark: '#322528',
    textLight: '#7a4650',
    textDark: '#d69ca6',
    label: 'Muted Rose',
  },
};
