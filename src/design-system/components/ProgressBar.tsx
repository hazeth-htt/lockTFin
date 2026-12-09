export interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showValue?: boolean;
  tone?: 'accent' | 'success' | 'warning' | 'danger';
  size?: 'sm' | 'md';
  customColor?: string;
  customTrackColor?: string;
}

const TONE_BAR: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  accent: 'bg-[var(--ds-accent-primary)]',
  success: 'bg-[var(--ds-status-success)]',
  warning: 'bg-[var(--ds-status-warning)]',
  danger: 'bg-[var(--ds-status-danger)]',
};

export function ProgressBar({
  value,
  max = 100,
  label,
  showValue = false,
  tone = 'accent',
  size = 'md',
  customColor,
  customTrackColor,
}: ProgressBarProps) {
  const safeMax = max <= 0 ? 100 : max;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));

  return (
    <div className="flex flex-col gap-1.5">
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-2 text-[12px]">
          {label ? (
            <span className="text-[var(--ds-text-secondary)]">{label}</span>
          ) : (
            <span />
          )}
          {showValue && (
            <span className="font-medium text-[var(--ds-text-primary)]">{pct}%</span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label ?? 'Progress'}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={Math.min(value, safeMax)}
        style={customTrackColor ? { backgroundColor: customTrackColor } : undefined}
        className={`w-full overflow-hidden rounded-full ${
          customTrackColor ? '' : 'bg-[var(--ds-bg-control)]'
        } ${size === 'sm' ? 'h-[5px]' : 'h-2'}`}
      >
        <div
          className={`ds-transition h-full rounded-full ${customColor ? '' : TONE_BAR[tone]}`}
          style={{
            width: `${pct}%`,
            ...(customColor ? { backgroundColor: customColor } : {}),
          }}
        />
      </div>
    </div>
  );
}
