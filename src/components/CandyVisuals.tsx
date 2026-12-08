import type { GoalColor } from '../types/planner';

export const CANDY_PALETTE: Record<
  GoalColor,
  {
    bentoClass: string;
    hex: string;
    softCircle: string;
    softText: string;
    pillClass: string;
  }
> = {
  violet: {
    bentoClass: 'bento-violet',
    hex: '#A78BFA',
    softCircle: 'bg-violet-100 text-violet-700',
    softText: 'text-violet-600',
    pillClass: 'bg-violet-300/90 text-zinc-950',
  },
  sky: {
    bentoClass: 'bento-sky',
    hex: '#3B82F6',
    softCircle: 'bg-blue-100 text-blue-700',
    softText: 'text-blue-600',
    pillClass: 'bg-sky-300/90 text-zinc-950',
  },
  rose: {
    bentoClass: 'bento-rose',
    hex: '#F472B6',
    softCircle: 'bg-pink-100 text-pink-700',
    softText: 'text-pink-600',
    pillClass: 'bg-pink-300/90 text-zinc-950',
  },
  amber: {
    bentoClass: 'bento-amber',
    hex: '#FB923C',
    softCircle: 'bg-orange-100 text-orange-700',
    softText: 'text-orange-600',
    pillClass: 'bg-orange-300/95 text-zinc-950',
  },
  emerald: {
    bentoClass: 'bento-emerald',
    hex: '#34D399',
    softCircle: 'bg-emerald-100 text-emerald-700',
    softText: 'text-emerald-600',
    pillClass: 'bg-emerald-300/90 text-zinc-950',
  },
};

export type DayTokenMood = 'empty' | 'done' | 'active' | 'overdue';

interface DayFaceTokenProps {
  mood: DayTokenMood;
  color?: GoalColor;
  size?: number;
}

export function DayFaceToken({ mood, color = 'rose', size = 34 }: DayFaceTokenProps) {
  if (mood === 'empty') {
    return (
      <span
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-full bg-zinc-200 text-xs font-medium text-zinc-400"
      >
        –
      </span>
    );
  }

  const fill =
    mood === 'done'
      ? '#16A34A'
      : mood === 'overdue'
        ? '#2563EB'
        : CANDY_PALETTE[color].hex;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      className="shrink-0 drop-shadow-xs"
    >
      <defs>
        <radialGradient id={`face-${mood}-${color}`} cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.08" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill={fill} />
      <circle cx="20" cy="20" r="19" fill={`url(#face-${mood}-${color})`} />

      {/* Left & Right Eyes */}
      <ellipse cx="14.2" cy="17.5" rx="3.3" ry="4" fill="#FFFFFF" />
      <ellipse cx="25.8" cy="17.5" rx="3.3" ry="4" fill="#FFFFFF" />
      <circle cx="14.7" cy="18.2" r="1.8" fill="#141416" />
      <circle cx="25.3" cy="18.2" r="1.8" fill="#141416" />

      {/* Expression */}
      {mood === 'done' && (
        <path
          d="M14 24.5C15.5 27.5 24.5 27.5 26 24.5"
          stroke="#141416"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      )}
      {mood === 'active' && (
        <path
          d="M16.5 25C18 26.8 22 26.8 23.5 25"
          stroke="#141416"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
      {mood === 'overdue' && (
        <>
          <path d="M11 12.5L16.5 14" stroke="#141416" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M29 12.5L23.5 14" stroke="#141416" strokeWidth="1.6" strokeLinecap="round" />
          <path
            d="M15.5 26.5C17.5 24 22.5 24 24.5 26.5"
            stroke="#141416"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

interface BlobMascotProps {
  variant?: 'cloud' | 'heart';
  className?: string;
}

export function BlobMascot({ variant = 'cloud', className = '' }: BlobMascotProps) {
  return (
    <svg
      viewBox="0 0 120 90"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
    >
      <defs>
        <linearGradient id={`blob-${variant}`} x1="0%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.38" />
        </linearGradient>
      </defs>

      {variant === 'heart' ? (
        <path
          d="M60 28C52 10 22 10 14 34C6 56 26 86 60 88C94 86 114 56 106 34C98 10 68 10 60 28Z"
          fill={`url(#blob-${variant})`}
        />
      ) : (
        <path
          d="M18 88C8 88 4 74 12 62C6 46 20 26 40 30C48 12 78 12 86 32C106 30 118 52 110 70C114 82 104 88 92 88H18Z"
          fill={`url(#blob-${variant})`}
        />
      )}

      {/* Expressive googly eyes */}
      <ellipse cx="48" cy="54" rx="10" ry="12.5" fill="#FFFFFF" />
      <ellipse cx="72" cy="54" rx="10" ry="12.5" fill="#FFFFFF" />
      <circle cx="50" cy="56" r="5.5" fill="#141416" />
      <circle cx="70" cy="56" r="5.5" fill="#141416" />
      <circle cx="52" cy="53.5" r="1.6" fill="#FFFFFF" />
      <circle cx="72" cy="53.5" r="1.6" fill="#FFFFFF" />
    </svg>
  );
}

interface MiniBentoBarsProps {
  ratios: number[]; // values from 0..1
}

export function MiniBentoBars({ ratios }: MiniBentoBarsProps) {
  const safeRatios = ratios.length > 0 ? ratios : [0.25, 0.45, 0.7, 0.5, 0.85, 0.4];
  return (
    <div className="flex h-11 items-end gap-1.5">
      {safeRatios.map((ratio, idx) => {
        const clamped = Math.max(0.16, Math.min(1, ratio));
        return (
          <div
            key={idx}
            className="flex h-full w-3 flex-col justify-end overflow-hidden rounded-full bg-white/45 p-0.5"
          >
            <div
              className="w-full rounded-full bg-zinc-900 transition-all"
              style={{ height: `${Math.round(clamped * 100)}%` }}
            />
          </div>
        );
      })}
    </div>
  );
}
