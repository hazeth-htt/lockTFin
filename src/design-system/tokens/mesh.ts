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
    surface: '#faf4e6',
    accent: '#9a7428',
    foreground: '#3b2d14',
    foregroundMuted: '#6b562e',
    innerSurface: '#ffffff',
    border: 'transparent',
    hoverBorder: 'rgba(154, 116, 40, 0.16)',
    innerBorder: 'transparent',
    progressTrack: 'rgba(154, 116, 40, 0.14)',
    progressFill: '#9a7428',
    tintedSoft: '#fbf6ea',
    tintedText: '#6f531f',
  },
  emerald: {
    surface: '#eef6f0',
    accent: '#3f7352',
    foreground: '#1c3525',
    foregroundMuted: '#42634e',
    innerSurface: '#ffffff',
    border: 'transparent',
    hoverBorder: 'rgba(63, 115, 82, 0.16)',
    innerBorder: 'transparent',
    progressTrack: 'rgba(63, 115, 82, 0.14)',
    progressFill: '#3f7352',
    tintedSoft: '#f1f8f3',
    tintedText: '#355440',
  },
  sky: {
    surface: '#eff5fa',
    accent: '#3f6f91',
    foreground: '#1a3242',
    foregroundMuted: '#426075',
    innerSurface: '#ffffff',
    border: 'transparent',
    hoverBorder: 'rgba(63, 111, 145, 0.16)',
    innerBorder: 'transparent',
    progressTrack: 'rgba(63, 111, 145, 0.14)',
    progressFill: '#3f6f91',
    tintedSoft: '#f2f7fb',
    tintedText: '#355870',
  },
  rose: {
    surface: '#faf0f2',
    accent: '#9c5a66',
    foreground: '#3f1f26',
    foregroundMuted: '#70444d',
    innerSurface: '#ffffff',
    border: 'transparent',
    hoverBorder: 'rgba(156, 90, 102, 0.16)',
    innerBorder: 'transparent',
    progressTrack: 'rgba(156, 90, 102, 0.14)',
    progressFill: '#9c5a66',
    tintedSoft: '#fcf3f5',
    tintedText: '#7a444f',
  },
  violet: {
    surface: '#f4f1f9',
    accent: '#746090',
    foreground: '#2b213a',
    foregroundMuted: '#584a6b',
    innerSurface: '#ffffff',
    border: 'transparent',
    hoverBorder: 'rgba(116, 96, 144, 0.16)',
    innerBorder: 'transparent',
    progressTrack: 'rgba(116, 96, 144, 0.14)',
    progressFill: '#746090',
    tintedSoft: '#f6f4fb',
    tintedText: '#5a4a70',
  },
  neutral: {
    surface: '#f7f7f8',
    accent: '#18181b',
    foreground: '#18181b',
    foregroundMuted: '#71717a',
    innerSurface: '#ffffff',
    border: 'transparent',
    hoverBorder: 'rgba(24, 24, 27, 0.06)',
    innerBorder: 'transparent',
    progressTrack: 'rgba(24, 24, 27, 0.10)',
    progressFill: '#18181b',
    tintedSoft: '#f4f4f6',
    tintedText: '#18181b',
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
