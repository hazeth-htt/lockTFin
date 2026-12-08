import { useId, useMemo, type CSSProperties } from 'react';
import { ICON_REGISTRY } from './iconRegistry';
import { ICON_SIZE_PX, type IconName, type IconSize, type IconTone } from './iconTypes';

export interface IconProps {
  name: IconName;
  size?: IconSize | number;
  tone?: IconTone;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

const TONE_COLOR_MAP: Record<IconTone, string> = {
  inherit: 'currentColor',
  primary: 'var(--ds-text-primary)',
  secondary: 'var(--ds-text-secondary)',
  muted: 'var(--ds-text-muted)',
  accent: 'var(--ds-accent-primary)',
  success: 'var(--ds-status-success)',
  warning: 'var(--ds-status-warning)',
  danger: 'var(--ds-status-danger)',
};

function extractInnerSvg(rawSvg: string, uniquePrefix: string): string {
  const start = rawSvg.indexOf('>');
  const end = rawSvg.lastIndexOf('</svg>');
  if (start === -1 || end === -1 || end <= start) return '';
  let inner = rawSvg.slice(start + 1, end);

  // Scope mask IDs per component instance so multiple icons with masks never collide in DOM.
  inner = inner.replace(/id="(mask-[^"]+)"/g, (_, id) => `id="${uniquePrefix}-${id}"`);
  inner = inner.replace(/url\(#(mask-[^)]+)\)/g, (_, id) => `url(#${uniquePrefix}-${id})`);
  return inner;
}

export function Icon({
  name,
  size = 'md',
  tone = 'inherit',
  label,
  className = '',
  style,
}: IconProps) {
  const reactId = useId();
  const safePrefix = useMemo(() => reactId.replace(/[^a-zA-Z0-9_-]/g, ''), [reactId]);
  const entry = ICON_REGISTRY[name];
  const px = typeof size === 'number' ? size : ICON_SIZE_PX[size];

  const innerMarkup = useMemo(
    () => extractInnerSvg(entry.rawSvg, safePrefix),
    [entry.rawSvg, safePrefix]
  );

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block shrink-0 align-middle select-none ${className}`}
      style={{ color: TONE_COLOR_MAP[tone], ...style }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      dangerouslySetInnerHTML={{ __html: innerMarkup }}
    />
  );
}
