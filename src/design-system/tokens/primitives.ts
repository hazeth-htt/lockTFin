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
    dot: '#5874DF',
    softLight: '#EDF0FF',
    softDark: 'rgba(88, 116, 223, 0.18)',
    textLight: '#3B54B8',
    textDark: '#A5B7F9',
    label: 'Cobalt',
  },
  emerald: {
    dot: '#238654',
    softLight: '#ECF8F1',
    softDark: 'rgba(35, 134, 84, 0.18)',
    textLight: '#1C6E45',
    textDark: '#78CFA0',
    label: 'Sage',
  },
  sky: {
    dot: '#256DB8',
    softLight: '#EEF6FF',
    softDark: 'rgba(37, 109, 184, 0.18)',
    textLight: '#1D5794',
    textDark: '#87BEFA',
    label: 'Cerulean',
  },
  amber: {
    dot: '#B96A12',
    softLight: '#FFF6E8',
    softDark: 'rgba(185, 106, 18, 0.18)',
    textLight: '#9A560B',
    textDark: '#F0B66B',
    label: 'Ochre',
  },
  rose: {
    dot: '#BF436E',
    softLight: '#FDF0F4',
    softDark: 'rgba(191, 67, 110, 0.18)',
    textLight: '#9C3156',
    textDark: '#EC9AB5',
    label: 'Clay',
  },
};
