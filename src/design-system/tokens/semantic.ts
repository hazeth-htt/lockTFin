export interface SemanticTokenSet {
  bgCanvas: string;
  bgWorkspace: string;
  bgSurface: string;
  bgSurfaceSecondary: string;
  bgSurfaceElevated: string;
  bgSurfaceHover: string;
  bgSelected: string;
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
  bgCanvas: '#f0efeb',
  bgWorkspace: '#f0efeb',
  bgSurface: '#f8f7f4',
  bgSurfaceSecondary: '#eae8e2',
  bgSurfaceElevated: '#ffffff',
  bgSurfaceHover: '#e5e3dd',
  bgSelected: '#dfddd6',
  textPrimary: '#292b28',
  textSecondary: '#62655e',
  textMuted: '#62655e',
  textPlaceholder: '#787b74',
  borderDefault: '#dddbd4',
  borderSubtle: '#e7e5df',
  borderStrong: '#c8c5bc',
  accentPrimary: '#292b28',
  accentStrong: '#292b28',
  accentHover: '#1e201d',
  accentSoft: '#dfddd6',
  accentText: '#292b28',
  accentForeground: '#ffffff',
  statusSuccess: '#3e6b52',
  statusSuccessSoft: '#e7f0ea',
  statusWarning: '#8a5e22',
  statusWarningSoft: '#f5ecdc',
  statusDanger: '#9e4248',
  statusDangerSoft: '#f6e7e8',
  statusInfo: '#4b678a',
  statusInfoSoft: '#e8eef4',
  focusRing: '#557e99',
  overlayBackdrop: 'rgba(25, 27, 24, 0.34)',
};

export const darkThemeTokens: SemanticTokenSet = {
  bgCanvas: '#181917',
  bgWorkspace: '#181917',
  bgSurface: '#222320',
  bgSurfaceSecondary: '#1b1c19',
  bgSurfaceElevated: '#2f322d',
  bgSurfaceHover: '#353833',
  bgSelected: '#3c3f39',
  textPrimary: '#f1f0ec',
  textSecondary: '#b6b8b1',
  textMuted: '#b6b8b1',
  textPlaceholder: '#9a9d96',
  borderDefault: '#363833',
  borderSubtle: '#2c2e2a',
  borderStrong: '#4a4d46',
  accentPrimary: '#ecebe5',
  accentStrong: '#ecebe5',
  accentHover: '#f7f6f1',
  accentSoft: '#3a3c37',
  accentText: '#f1f0ec',
  accentForeground: '#1e201d',
  statusSuccess: '#9bc9ab',
  statusSuccessSoft: 'rgba(155, 201, 171, 0.14)',
  statusWarning: '#e2b878',
  statusWarningSoft: 'rgba(226, 184, 120, 0.14)',
  statusDanger: '#e49aa0',
  statusDangerSoft: 'rgba(228, 154, 160, 0.14)',
  statusInfo: '#9cbcd6',
  statusInfoSoft: 'rgba(156, 188, 214, 0.14)',
  focusRing: '#8fb8d4',
  overlayBackdrop: 'rgba(10, 11, 10, 0.62)',
};
