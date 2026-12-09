import type { CSSProperties } from 'react';
import type { ThemeMode } from '../themes/ThemeProvider';
import type { GoalColor } from '../../types/planner';

export type MeshPaletteKey = GoalColor | 'neutral';

export type MeshCompositionId =
  | 'bloom'
  | 'drift'
  | 'aurora'
  | 'warm-bloom'
  | 'chromatic-drift'
  | 'soft-coral'
  | 'diffused-waves';

export type MeshIntensity = 'subtle' | 'balanced' | 'expressive';

export interface MeshColorTokens {
  surface: string;
  accent: string;
  foreground: string;
  foregroundMuted: string;
  innerSurface: string;
  border: string;
  hoverBorder: string;
  innerBorder: string;
  progressTrack: string;
  progressFill: string;
  tintedSoft: string;
  tintedText: string;
}

/**
 * Editorial Minimalism — Muted solid tonal families (Light Mode).
 * Project colors provide calm identity without decorative gradients or glow.
 */
export const MESH_LIGHT_PALETTES: Record<MeshPaletteKey, MeshColorTokens> = {
  amber: {
    surface: '#ead9ad',
    accent: '#9d7936',
    foreground: '#3b2d14',
    foregroundMuted: '#634f29',
    innerSurface: '#fcfbf7',
    border: '#dcc896',
    hoverBorder: '#c5ad73',
    innerBorder: 'rgba(157, 121, 54, 0.14)',
    progressTrack: 'rgba(157, 121, 54, 0.18)',
    progressFill: '#9d7936',
    tintedSoft: '#f3ebd4',
    tintedText: '#6f531f',
  },
  emerald: {
    surface: '#cfdfd2',
    accent: '#52765e',
    foreground: '#1f3526',
    foregroundMuted: '#42604c',
    innerSurface: '#f8fbf9',
    border: '#bdd0c1',
    hoverBorder: '#9fb8a5',
    innerBorder: 'rgba(82, 118, 94, 0.14)',
    progressTrack: 'rgba(82, 118, 94, 0.18)',
    progressFill: '#52765e',
    tintedSoft: '#e5efe7',
    tintedText: '#355440',
  },
  sky: {
    surface: '#d5e3ed',
    accent: '#557e99',
    foreground: '#1e3342',
    foregroundMuted: '#415d70',
    innerSurface: '#f8fbfd',
    border: '#c2d4e2',
    hoverBorder: '#a3bdd1',
    innerBorder: 'rgba(85, 126, 153, 0.14)',
    progressTrack: 'rgba(85, 126, 153, 0.18)',
    progressFill: '#557e99',
    tintedSoft: '#e8f0f6',
    tintedText: '#395a70',
  },
  rose: {
    surface: '#ebd6d8',
    accent: '#a36973',
    foreground: '#422127',
    foregroundMuted: '#6e434b',
    innerSurface: '#fdf9fa',
    border: '#dec3c6',
    hoverBorder: '#c9a6ab',
    innerBorder: 'rgba(163, 105, 115, 0.14)',
    progressTrack: 'rgba(163, 105, 115, 0.18)',
    progressFill: '#a36973',
    tintedSoft: '#f5e9ea',
    tintedText: '#7a4650',
  },
  violet: {
    surface: '#dfd8ea',
    accent: '#827098',
    foreground: '#2e243b',
    foregroundMuted: '#564869',
    innerSurface: '#faf9fc',
    border: '#cfc6df',
    hoverBorder: '#b6a9cc',
    innerBorder: 'rgba(130, 112, 152, 0.14)',
    progressTrack: 'rgba(130, 112, 152, 0.18)',
    progressFill: '#827098',
    tintedSoft: '#eeeaf5',
    tintedText: '#5e4e73',
  },
  neutral: {
    surface: '#e5e3dd',
    accent: '#292b28',
    foreground: '#292b28',
    foregroundMuted: '#62655e',
    innerSurface: '#ffffff',
    border: '#d7d5ce',
    hoverBorder: '#c4c1b8',
    innerBorder: 'rgba(41, 43, 40, 0.08)',
    progressTrack: 'rgba(41, 43, 40, 0.14)',
    progressFill: '#292b28',
    tintedSoft: '#dfddd6',
    tintedText: '#292b28',
  },
};

/**
 * Editorial Minimalism — Dark Mode muted solid tonal families.
 * Deep, calm solid outer shells paired with neutral #222320 inner surfaces.
 */
export const MESH_DARK_PALETTES: Record<MeshPaletteKey, MeshColorTokens> = {
  amber: {
    surface: '#3a3322',
    accent: '#d4b46a',
    foreground: '#f5efe0',
    foregroundMuted: '#cabfa4',
    innerSurface: '#222320',
    border: '#4d442e',
    hoverBorder: '#64583c',
    innerBorder: 'rgba(212, 180, 106, 0.16)',
    progressTrack: 'rgba(245, 239, 224, 0.16)',
    progressFill: '#d4b46a',
    tintedSoft: '#332d20',
    tintedText: '#d4b46a',
  },
  emerald: {
    surface: '#243329',
    accent: '#8eb89b',
    foreground: '#ebf4ee',
    foregroundMuted: '#b5cbb9',
    innerSurface: '#222320',
    border: '#324739',
    hoverBorder: '#435e4c',
    innerBorder: 'rgba(142, 184, 155, 0.16)',
    progressTrack: 'rgba(235, 244, 238, 0.16)',
    progressFill: '#8eb89b',
    tintedSoft: '#222e26',
    tintedText: '#8eb89b',
  },
  sky: {
    surface: '#24313b',
    accent: '#8fb8d4',
    foreground: '#ebf2f7',
    foregroundMuted: '#b4c8d6',
    innerSurface: '#222320',
    border: '#324452',
    hoverBorder: '#435b6d',
    innerBorder: 'rgba(143, 184, 212, 0.16)',
    progressTrack: 'rgba(235, 242, 247, 0.16)',
    progressFill: '#8fb8d4',
    tintedSoft: '#222c34',
    tintedText: '#8fb8d4',
  },
  rose: {
    surface: '#39282c',
    accent: '#d69ca6',
    foreground: '#f7ecee',
    foregroundMuted: '#d2b5ba',
    innerSurface: '#222320',
    border: '#4d373b',
    hoverBorder: '#63484d',
    innerBorder: 'rgba(214, 156, 166, 0.16)',
    progressTrack: 'rgba(247, 236, 238, 0.16)',
    progressFill: '#d69ca6',
    tintedSoft: '#322528',
    tintedText: '#d69ca6',
  },
  violet: {
    surface: '#2e2938',
    accent: '#b5a4cc',
    foreground: '#f1eef7',
    foregroundMuted: '#c3bad1',
    innerSurface: '#222320',
    border: '#3f384d',
    hoverBorder: '#534a66',
    innerBorder: 'rgba(181, 164, 204, 0.16)',
    progressTrack: 'rgba(241, 238, 247, 0.16)',
    progressFill: '#b5a4cc',
    tintedSoft: '#292531',
    tintedText: '#b5a4cc',
  },
  neutral: {
    surface: '#2a2c29',
    accent: '#ecebe5',
    foreground: '#f1f0ec',
    foregroundMuted: '#b3b5ae',
    innerSurface: '#222320',
    border: '#363833',
    hoverBorder: '#4a4d46',
    innerBorder: 'rgba(241, 240, 236, 0.08)',
    progressTrack: 'rgba(241, 240, 236, 0.16)',
    progressFill: '#ecebe5',
    tintedSoft: '#31332f',
    tintedText: '#f1f0ec',
  },
};

export function selectMeshComposition(
  _palette: MeshPaletteKey,
  _seedKey?: string
): MeshCompositionId {
  return 'bloom';
}

export function getMeshPaletteTokens(
  palette: MeshPaletteKey,
  theme: ThemeMode
): MeshColorTokens {
  return theme === 'dark' ? MESH_DARK_PALETTES[palette] : MESH_LIGHT_PALETTES[palette];
}

export function getMeshCssVars(
  palette: MeshPaletteKey,
  theme: ThemeMode
): CSSProperties {
  const tokens = getMeshPaletteTokens(palette, theme);
  return {
    '--mb': tokens.surface,
    '--mi': tokens.foreground,
    '--mesh-fg': tokens.foreground,
    '--mesh-fg-muted': tokens.foregroundMuted,
    '--mesh-border': tokens.border,
    '--mesh-hover-border': tokens.hoverBorder,
    '--mesh-inner-border': tokens.innerBorder,
    '--ps': tokens.innerSurface,
    '--pa': tokens.progressFill,
    '--mesh-progress-track': tokens.progressTrack,
    '--mesh-progress-fill': tokens.progressFill,
    '--mesh-tinted-soft': tokens.tintedSoft,
    '--mesh-tinted-text': tokens.tintedText,
  } as CSSProperties;
}
