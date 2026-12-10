import type { HTMLAttributes, ReactNode } from 'react';
import { useTheme } from '../themes/ThemeProvider';
import {
  getMeshCssVars,
  selectMeshComposition,
  type MeshCompositionId,
  type MeshIntensity,
  type MeshPaletteKey,
} from '../tokens/mesh';

export type SurfaceRadius = 'md' | 'lg' | 'xl';

const SHELL_RADIUS: Record<SurfaceRadius, string> = {
  md: 'rounded-[16px]',
  lg: 'rounded-[20px]',
  xl: 'rounded-[24px]',
};

const INNER_RADIUS: Record<SurfaceRadius, string> = {
  md: 'rounded-[11px]',
  lg: 'rounded-[14px]',
  xl: 'rounded-[17px]',
};

export interface MeshSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  palette?: MeshPaletteKey;
  seedKey?: string;
  composition?: MeshCompositionId;
  intensity?: MeshIntensity;
  radius?: SurfaceRadius;
  interactive?: boolean;
  children: ReactNode;
}

export function MeshSurface({
  palette = 'neutral',
  seedKey,
  composition,
  intensity = 'balanced',
  radius = 'lg',
  interactive = false,
  className = '',
  style,
  children,
  ...rest
}: MeshSurfaceProps) {
  const { theme } = useTheme();
  const resolvedComposition = composition ?? selectMeshComposition(palette, seedKey);
  const cssVars = getMeshCssVars(palette, theme);

  return (
    <div
      data-mesh-intensity={intensity}
      style={{ ...cssVars, ...style }}
      className={`ds-mesh-surface ds-mesh-comp-${resolvedComposition} ${SHELL_RADIUS[radius]} ${
        interactive ? 'ds-mesh-interactive' : ''
      } ${className}`}
      {...rest}
    >
      <div className="relative z-[1] flex h-full min-h-0 flex-col">{children}</div>
    </div>
  );
}

export interface InnerContentSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  radius?: SurfaceRadius;
  padding?: 'none' | 'sm' | 'md';
  tone?: 'mesh' | 'neutral';
  children: ReactNode;
}

const INNER_PADDING = {
  none: '',
  sm: 'p-2.5',
  md: 'p-3.5',
};

export function InnerContentSurface({
  radius = 'lg',
  padding = 'sm',
  tone = 'mesh',
  className = '',
  children,
  ...rest
}: InnerContentSurfaceProps) {
  const toneClass =
    tone === 'neutral'
      ? 'bg-[var(--ds-bg-surface-elevated)] text-[var(--ds-text-primary)]'
      : 'ds-inner-surface';

  return (
    <div
      className={`${INNER_RADIUS[radius]} ${INNER_PADDING[padding]} ${toneClass} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface LayeredSurfaceProps extends Omit<MeshSurfaceProps, 'children'> {
  header?: ReactNode;
  footer?: ReactNode;
  contentPadding?: 'none' | 'sm' | 'md';
  contentTone?: 'mesh' | 'neutral';
  contentClassName?: string;
  children: ReactNode;
}

/**
 * Reusable Layered Widget composition:
 * Organic Mesh Shell -> Header (colored layer) -> Inner Content Surface (readable) -> Footer
 */
export function LayeredSurface({
  header,
  footer,
  contentPadding = 'sm',
  contentTone = 'mesh',
  contentClassName = '',
  radius = 'lg',
  className = '',
  children,
  ...rest
}: LayeredSurfaceProps) {
  return (
    <MeshSurface radius={radius} className={`p-2.5 ${className}`} {...rest}>
      {header && <div className="px-2 pt-1 pb-2.5">{header}</div>}
      <InnerContentSurface
        radius={radius}
        padding={contentPadding}
        tone={contentTone}
        className={`flex-1 min-h-0 ${contentClassName}`}
      >
        {children}
      </InnerContentSurface>
      {footer && <div className="px-2 pt-2 pb-1">{footer}</div>}
    </MeshSurface>
  );
}

export interface TintedSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  palette: MeshPaletteKey;
  radius?: 'md' | 'lg';
  children: ReactNode;
}

export function TintedSurface({
  palette,
  radius = 'md',
  className = '',
  style,
  children,
  ...rest
}: TintedSurfaceProps) {
  const { theme } = useTheme();
  const cssVars = getMeshCssVars(palette, theme);

  return (
    <div
      style={{
        ...cssVars,
        backgroundColor: 'var(--mesh-tinted-soft)',
        borderColor: 'var(--mesh-inner-border)',
        ...style,
      }}
      className={`border ${radius === 'lg' ? 'rounded-[16px]' : 'rounded-[12px]'} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
