import { primitiveColors } from './primitives';

export interface SemanticTokenSet {
  bgCanvas: string;
  bgSurface: string;
  bgSurfaceSecondary: string;
  bgSurfaceElevated: string;
  bgSurfaceHover: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textPlaceholder: string;
  borderDefault: string;
  borderSubtle: string;
  borderStrong: string;
  accentPrimary: string;
  accentStrong: string;
  accentHover: string;
  accentSoft: string;
  accentText: string;
  accentForeground: string;
  statusSuccess: string;
  statusSuccessSoft: string;
  statusWarning: string;
  statusWarningSoft: string;
  statusDanger: string;
  statusDangerSoft: string;
  statusInfo: string;
  statusInfoSoft: string;
  focusRing: string;
  overlayBackdrop: string;
}

export const lightThemeTokens: SemanticTokenSet = {
  bgCanvas: primitiveColors.neutral[100], // #F2F2F2
  bgSurface: primitiveColors.neutral[0], // #FFFFFF
  bgSurfaceSecondary: primitiveColors.neutral[50], // #F7F7F7
  bgSurfaceElevated: primitiveColors.neutral[0], // #FFFFFF
  bgSurfaceHover: primitiveColors.neutral[150], // #EBEBEB
  textPrimary: primitiveColors.neutral[900], // #191919
  textSecondary: primitiveColors.neutral[600], // #666666
  textMuted: '#6B6B6B', // >= 4.7:1 on #F2F2F2 & #FFFFFF
  textPlaceholder: primitiveColors.neutral[500], // #858585
  borderDefault: primitiveColors.neutral[200], // #E5E5E5
  borderSubtle: '#EFEFEF',
  borderStrong: primitiveColors.neutral[300], // #D4D4D4
  accentPrimary: primitiveColors.accent[500], // #5874DF
  accentStrong: primitiveColors.accent[600], // #4A65D3 (AA white contrast)
  accentHover: primitiveColors.accent[700], // #3B54B8
  accentSoft: primitiveColors.accent[50], // #EDF0FF
  accentText: primitiveColors.accent[700], // #3B54B8
  accentForeground: primitiveColors.neutral[0],
  statusSuccess: primitiveColors.green[500],
  statusSuccessSoft: primitiveColors.green[50],
  statusWarning: primitiveColors.amber[500],
  statusWarningSoft: primitiveColors.amber[50],
  statusDanger: primitiveColors.red[500],
  statusDangerSoft: primitiveColors.red[50],
  statusInfo: primitiveColors.accent[600],
  statusInfoSoft: primitiveColors.accent[50],
  focusRing: primitiveColors.accent[500],
  overlayBackdrop: 'rgba(25, 25, 25, 0.32)',
};

export const darkThemeTokens: SemanticTokenSet = {
  bgCanvas: primitiveColors.neutral[950], // #111214
  bgSurface: '#181A1D',
  bgSurfaceSecondary: primitiveColors.neutral[850], // #202226
  bgSurfaceElevated: '#24272C',
  bgSurfaceHover: '#282B31',
  textPrimary: '#F2F3F5',
  textSecondary: '#A8ADB8',
  textMuted: '#8E94A2',
  textPlaceholder: '#6F7583',
  borderDefault: primitiveColors.neutral[800], // #2A2D33
  borderSubtle: '#22252A',
  borderStrong: '#3B3F47',
  accentPrimary: '#6E88EB',
  accentStrong: primitiveColors.accent[500], // #5874DF
  accentHover: '#4B67D6',
  accentSoft: 'rgba(110, 136, 235, 0.16)',
  accentText: '#A7B9F8',
  accentForeground: primitiveColors.neutral[0],
  statusSuccess: '#49B67E',
  statusSuccessSoft: 'rgba(73, 182, 126, 0.16)',
  statusWarning: '#E09A43',
  statusWarningSoft: 'rgba(224, 154, 67, 0.16)',
  statusDanger: '#E86B6B',
  statusDangerSoft: 'rgba(232, 107, 107, 0.16)',
  statusInfo: '#7B93EC',
  statusInfoSoft: 'rgba(123, 147, 236, 0.16)',
  focusRing: '#7B93EC',
  overlayBackdrop: 'rgba(0, 0, 0, 0.6)',
};
