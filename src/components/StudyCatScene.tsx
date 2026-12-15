import { useId } from 'react';
import { Icon, useTheme } from '../design-system';

export type StudyCatState = 'idle' | 'running' | 'paused' | 'finished';

interface StudyCatSceneProps {
  state: StudyCatState;
  expanded?: boolean;
  onToggleExpand?: () => void;
}

export function StudyCatScene({
  state,
  expanded = false,
  onToggleExpand,
}: StudyCatSceneProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const leftEyeClipId = `${uid}-left-eye`;
  const rightEyeClipId = `${uid}-right-eye`;
  const windowClipId = `${uid}-window`;

  const isRunning = state === 'running';
  const isPaused = state === 'paused';
  const isFinished = state === 'finished';
  const shouldBlink = state === 'idle' || state === 'paused';

  const catInk = 'var(--ds-text-primary)';
  const cutoutFill = 'var(--ds-bg-surface-elevated)';
  const headAnimClass = isRunning
    ? 'lofi-head-study'
    : isFinished
      ? 'lofi-head-finish'
      : 'lofi-head-idle';

  return (
    <div
      className={`ds-surface-informational relative w-full overflow-hidden rounded-[20px] bg-[var(--ds-bg-surface-secondary)] ${
        expanded ? 'max-w-[540px]' : ''
      }`}
    >
      {onToggleExpand && (
        <button
          type="button"
          onClick={onToggleExpand}
          aria-label={expanded ? 'Thu gọn khung cảnh' : 'Mở rộng toàn màn hình'}
          title={expanded ? 'Thu gọn' : 'Toàn màn hình'}
          className="ds-transition-fast ds-surface-interactive-sm absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--ds-text-primary)] cursor-pointer"
        >
          <Icon name={expanded ? 'close' : 'desktop'} size="xs" />
          <span>{expanded ? 'Thu gọn' : 'Toàn màn hình'}</span>
        </button>
      )}

      <svg
        viewBox="0 0 360 196"
        className="block h-auto w-full select-none"
        role="img"
        aria-label="Mèo LOCK TF IN đang ngồi học cùng bạn"
      >
        <defs>
          <clipPath id={leftEyeClipId}>
            <ellipse
              cx="34.0"
              cy="36.8"
              rx="8.4"
              ry="5.9"
              transform="rotate(6 34.0 36.8)"
            />
          </clipPath>
          <clipPath id={rightEyeClipId}>
            <ellipse
              cx="66.0"
              cy="36.8"
              rx="8.4"
              ry="5.9"
              transform="rotate(-6 66.0 36.8)"
            />
          </clipPath>
          <clipPath id={windowClipId}>
            <rect x="22" y="18" width="84" height="70" rx="18" />
          </clipPath>
        </defs>

        {/* Rounded Window on Left Wall (Soft Monochromatic Sky & Mullions) */}
        <g>
          <g clipPath={`url(#${windowClipId})`}>
            <rect
              x="22"
              y="18"
              width="84"
              height="70"
              fill="var(--ds-bg-control)"
            />
            {isDark ? (
              <>
                <path
                  d="M78 33 a9 9 0 1 0 9 11.5 a7.4 7.4 0 1 1 -9 -11.5 Z"
                  fill="var(--ds-text-muted)"
                  fillOpacity="0.55"
                />
                <circle
                  cx="39"
                  cy="34"
                  r="1.7"
                  fill="var(--ds-text-muted)"
                  className="lofi-star-soft"
                />
                <circle
                  cx="55"
                  cy="45"
                  r="1.3"
                  fill="var(--ds-text-muted)"
                  className="lofi-star-soft"
                  style={{ animationDelay: '1.4s' }}
                />
                <circle
                  cx="44"
                  cy="61"
                  r="1.5"
                  fill="var(--ds-text-muted)"
                  className="lofi-star-soft"
                  style={{ animationDelay: '2.5s' }}
                />
              </>
            ) : (
              <>
                <circle
                  cx="82"
                  cy="36"
                  r="8"
                  fill="var(--ds-bg-surface-elevated)"
                  fillOpacity="0.72"
                />
                <g className="lofi-cloud-drift">
                  <path
                    d="M36 56 h24 a6.5 6.5 0 0 0 0 -13 a8 8 0 0 0 -15 -2 a6 6 0 0 0 -9 15 Z"
                    fill="var(--ds-bg-surface-elevated)"
                    fillOpacity="0.92"
                  />
                </g>
              </>
            )}
          </g>

          {/* Soft Rounded Mullions & Windowsill Pill */}
          <line
            x1="64"
            y1="20"
            x2="64"
            y2="86"
            stroke="var(--ds-bg-surface-secondary)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <line
            x1="24"
            y1="53"
            x2="104"
            y2="53"
            stroke="var(--ds-bg-surface-secondary)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <rect
            x="18"
            y="86"
            width="92"
            height="6"
            rx="3"
            fill="var(--ds-bg-selected)"
          />
        </g>

        {/* Rounded Minimalist Desk Lamp (Right) */}
        <g>
          {/* Subtle soft light cone over study area */}
          <path
            d="M255 64 L283 64 L238 142 Q184 148 134 142 Z"
            fill={catInk}
            fillOpacity={isRunning ? 0.042 : 0.022}
          />
          {/* Compact circular pill base */}
          <rect
            x="278"
            y="132"
            width="28"
            height="8"
            rx="4"
            fill={catInk}
          />
          {/* Smooth curved lamp arm */}
          <path
            d="M292 133 C298 103, 293 74, 274 58"
            fill="none"
            stroke={catInk}
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          {/* Soft rounded dome shade */}
          <path
            d="M254 62 C254 47, 282 45, 286 59 C287 63, 283 65, 279 65 H259 C255 65, 254 63.5, 254 62 Z"
            fill={catInk}
          />
          <ellipse
            cx="270"
            cy="65"
            rx="5"
            ry="2.3"
            fill="var(--ds-bg-surface-elevated)"
            fillOpacity="0.72"
          />
        </g>

        {/* Soft Rounded Study Desk Surface */}
        <g>
          <rect
            x="6"
            y="135"
            width="348"
            height="68"
            rx="16"
            fill="var(--ds-bg-control)"
          />
          <rect
            x="14"
            y="135"
            width="332"
            height="2.5"
            rx="1.25"
            fill="var(--ds-border-default)"
            opacity="0.65"
          />
        </g>

        {/* Short, Plump Coffee Cup & Soft Steam (Left Desk) */}
        <g>
          {/* Rounded handle */}
          <path
            d="M72 123 H75.5 A4.5 4.5 0 0 1 75.5 133 H71.5"
            fill="none"
            stroke="var(--ds-bg-selected)"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          {/* Chubby rounded ceramic body */}
          <path
            d="M46 122 C46 119.5, 48 118, 51 118 H69 C72 118, 74 119.5, 74 122 C74 134, 69.5 140.5, 60 140.5 C50.5 140.5, 46 134, 46 122 Z"
            fill="var(--ds-bg-selected)"
          />
          {/* Subtle coffee rim depth */}
          <ellipse
            cx="60"
            cy="120.5"
            rx="10.5"
            ry="2.2"
            fill="var(--ds-text-muted)"
            fillOpacity="0.32"
          />
          {/* Soft rising coffee steam */}
          <path
            d="M56 113 C53.5 108.5, 58 104, 55.5 99"
            fill="none"
            stroke="var(--ds-text-muted)"
            strokeWidth="1.6"
            strokeLinecap="round"
            className="lofi-steam-a"
          />
          <path
            d="M64 114 C66.5 109, 62 104, 64.5 98.5"
            fill="none"
            stroke="var(--ds-text-muted)"
            strokeWidth="1.6"
            strokeLinecap="round"
            className="lofi-steam-b"
          />
        </g>

        {/* Rounded Potted Plant with Small Plump Leaves (Far Right Desk) */}
        <g>
          {/* Small plump rounded leaves */}
          <g className="lofi-leaf-sway">
            <path
              d="M329 120 C324 112, 319 109, 321 105 C323 102, 328 105, 329 113 Z"
              fill="var(--ds-text-muted)"
              fillOpacity="0.72"
            />
            <path
              d="M329 120 C334 112, 339 109, 337 105 C335 102, 330 105, 329 113 Z"
              fill="var(--ds-text-muted)"
              fillOpacity="0.88"
            />
            <ellipse
              cx="329"
              cy="108"
              rx="3.4"
              ry="6"
              fill="var(--ds-text-secondary)"
              fillOpacity="0.78"
            />
          </g>
          {/* Chubby rounded pot */}
          <path
            d="M317 124 C317 122, 319 121, 321.5 121 H336.5 C339 121, 341 122, 341 124 C340.5 135, 337 140.5, 329 140.5 C321 140.5, 317.5 135, 317 124 Z"
            fill="var(--ds-bg-selected)"
          />
          {/* Rounded pot collar */}
          <rect
            x="315"
            y="119"
            width="28"
            height="5.5"
            rx="2.75"
            fill="var(--ds-border-strong)"
            fillOpacity="0.55"
          />
        </g>

        {/* ===================================================================
            LOCK TF IN Cat Character — Grounded Torso, Head, Tail & Shoulders
            =================================================================== */}
        <g transform="translate(128, 34) scale(1.04)">
          <g className={isPaused ? 'lofi-stretch' : undefined}>
            <g className="lofi-breathe">
              {/* Soft rounded tail peeking behind left side */}
              <g className="lofi-tail-sway">
                <path
                  d="M12 91 C0 89, -4 78, 2 69 C5 64, 11 66, 10 72 C9 78, 12 83, 17 86 Z"
                  fill={catInk}
                />
              </g>

              {/* Lower Torso & Chest grounded cleanly onto desk behind notebook */}
              <path
                d="M18.6 56.5 C14.2 66.5, 9.6 80.5, 7.6 94.0 L7.6 101.0 L92.4 101.0 L92.4 94.0 C90.4 80.5, 85.8 66.5, 81.4 56.5 L80 48 L20 48 Z"
                fill={catInk}
              />

              {/* Independent Head Group */}
              <g className={headAnimClass}>
                {/* Left Ear */}
                <g className="lofi-ear-l">
                  <path
                    d="M19.5 32 C17.8 22, 16.9 13, 18.6 7.4 C20.0 2.9, 24.4 2.4, 28.8 6.0 C33.5 9.8, 37.8 15.2, 41.2 20.6 L38 30 Z"
                    fill={catInk}
                  />
                </g>

                {/* Right Ear */}
                <g className="lofi-ear-r">
                  <path
                    d="M80.5 32 C82.2 22, 83.1 13, 81.4 7.4 C80.0 2.9, 75.6 2.4, 71.2 6.0 C66.5 9.8, 62.2 15.2, 58.8 20.6 L62 30 Z"
                    fill={catInk}
                  />
                </g>

                {/* Exact Head, Crown & Cheek Contour */}
                <path
                  d="M19.5 31.0 C19.8 34.2, 17.6 36.2, 15.6 39.2 C13.5 42.4, 13.6 47.4, 15.8 51.8 C17.0 54.2, 18.0 56.2, 18.8 57.6 L81.2 57.6 C82.0 56.2, 83.0 54.2, 84.2 51.8 C86.4 47.4, 86.5 42.4, 84.4 39.2 C82.4 36.2, 80.2 34.2, 80.5 31.0 C79.8 24.0, 74.0 20.4, 62.0 20.0 C55.0 18.2, 45.0 18.2, 38.0 20.0 C26.0 20.4, 20.2 24.0, 19.5 31.0 Z"
                  fill={catInk}
                />

                {/* Left Eye Cutout + Pupil */}
                <g clipPath={`url(#${leftEyeClipId})`}>
                  <ellipse
                    cx="34.0"
                    cy="36.8"
                    rx="8.4"
                    ry="5.9"
                    fill={cutoutFill}
                    transform="rotate(6 34.0 36.8)"
                  />
                  <g transform={isRunning ? 'translate(0, 1.3)' : undefined}>
                    <ellipse
                      cx="34.3"
                      cy="33.7"
                      rx="5.2"
                      ry="5.9"
                      fill={catInk}
                    />
                  </g>
                  {isFinished && (
                    <path
                      d="M25 41.2 Q34 37.5 43 41.2 L43 44 L25 44 Z"
                      fill={catInk}
                    />
                  )}
                  {shouldBlink && (
                    <rect
                      x="24"
                      y="29"
                      width="20"
                      height="15"
                      fill={catInk}
                      className="lofi-blink"
                    />
                  )}
                </g>

                {/* Right Eye Cutout + Pupil */}
                <g clipPath={`url(#${rightEyeClipId})`}>
                  <ellipse
                    cx="66.0"
                    cy="36.8"
                    rx="8.4"
                    ry="5.9"
                    fill={cutoutFill}
                    transform="rotate(-6 66.0 36.8)"
                  />
                  <g transform={isRunning ? 'translate(0, 1.3)' : undefined}>
                    <ellipse
                      cx="65.7"
                      cy="33.7"
                      rx="5.2"
                      ry="5.9"
                      fill={catInk}
                    />
                  </g>
                  {isFinished && (
                    <path
                      d="M57 41.2 Q66 37.5 75 41.2 L75 44 L57 44 Z"
                      fill={catInk}
                    />
                  )}
                  {shouldBlink && (
                    <rect
                      x="56"
                      y="29"
                      width="20"
                      height="15"
                      fill={catInk}
                      className="lofi-blink"
                    />
                  )}
                </g>

                {/* Exact Inverted Rounded-Triangle Nose Cutout */}
                <path
                  d="M46.2 44.6 C48.2 44.0, 51.8 44.0, 53.8 44.6 C54.6 44.9, 54.6 45.8, 54.0 46.5 L51.1 49.4 C50.5 50.0, 49.5 50.0, 48.9 49.4 L46.0 46.5 C45.4 45.8, 45.4 44.9, 46.2 44.6 Z"
                  fill={cutoutFill}
                />
              </g>
            </g>
          </g>
        </g>

        {/* Thicker, Rounded Open Notebook with Gently Curved Pages */}
        <g>
          {/* Chunky Rounded Cover Base */}
          <rect
            x="122"
            y="135"
            width="116"
            height="34"
            rx="10"
            fill="var(--ds-bg-selected)"
          />
          {/* Thick Page-Stack Depth Layer */}
          <rect
            x="126"
            y="136.5"
            width="108"
            height="29.5"
            rx="7"
            fill="var(--ds-border-default)"
          />
          {/* Gently Curved Left Page */}
          <path
            d="M180 138 C166 131.5, 142 131.5, 128 136.5 L128 161.5 C142 156.5, 166 156.5, 180 163.5 Z"
            fill="var(--ds-bg-surface-elevated)"
          />
          {/* Gently Curved Right Page */}
          <path
            d="M180 138 C194 131.5, 218 131.5, 232 136.5 L232 161.5 C218 156.5, 194 156.5, 180 163.5 Z"
            fill="var(--ds-bg-surface-elevated)"
          />
          {/* Soft Central Fold */}
          <rect
            x="178.5"
            y="137.5"
            width="3"
            height="26"
            rx="1.5"
            fill="var(--ds-bg-selected)"
            opacity="0.7"
          />

          {/* Soft Curved Note Strokes Following Page Arch */}
          <g
            fill="none"
            stroke="var(--ds-border-strong)"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.65"
          >
            <path d="M136 142 Q153 139.5 170 142.5" />
            <path d="M136 147.5 Q152 145 168 148" />
            <path d="M136 153 Q149 151 162 153" />
            <path d="M189 142.5 Q206 139.5 223 142" />
            <path
              d="M189 148 Q205 145.5 219 147.5"
              opacity={isRunning || isFinished ? 0.9 : 0.35}
            />
            <path
              d="M189 153 Q202 151 212 152.5"
              opacity={isFinished ? 0.9 : 0.25}
            />
          </g>

          {/* Occasional Soft Curved Page-Turn Leaf */}
          {isRunning && (
            <path
              d="M180 138 C194 131.5, 218 131.5, 232 136.5 L232 161.5 C218 156.5, 194 156.5, 180 163.5 Z"
              fill="var(--ds-bg-surface-elevated)"
              stroke="var(--ds-border-default)"
              strokeWidth="0.9"
              className="lofi-page-turn"
            />
          )}
        </g>

        {/* Continuous Rounded Front Limbs + Shorter Chunky Pencil */}
        <g className={isPaused ? 'lofi-stretch' : undefined}>
          {/* Left Forelimb — rounded root tucked strictly inside torso contour */}
          <g className="lofi-arm-rest-l">
            <path
              d="M151 108 C144 108, 140.5 117, 141 131 C141.5 138, 146 142.5, 153 142.5 C159 142.5, 162 138.5, 160.5 133.5 C159 129, 157 125.5, 157.5 117 C158 111, 155.5 108, 151 108 Z"
              fill={catInk}
            />
          </g>

          {isRunning ? (
            /* Right Forelimb + Chunky Pencil pivoting naturally from right shoulder */
            <g className="lofi-arm-write">
              <g transform="translate(198, 129) rotate(-25)">
                {/* Rounded Eraser End */}
                <rect
                  x="0"
                  y="0"
                  width="5"
                  height="3.5"
                  rx="2"
                  fill="var(--ds-bg-selected)"
                />
                {/* Short Chunky Shaft */}
                <rect
                  x="0"
                  y="2.5"
                  width="5"
                  height="13.5"
                  rx="2.2"
                  fill="var(--ds-text-secondary)"
                />
                {/* Soft Rounded Tip */}
                <path
                  d="M0.4 15.5 H4.6 L3.1 19.4 Q2.5 20.4 1.9 19.4 Z"
                  fill={catInk}
                />
              </g>
              <path
                d="M209 108 C216 108, 219 117, 217 132 C215 140, 209 144, 201 143.5 C195 143, 192.5 139, 194.5 134.5 C196.5 130.5, 202 127.5, 203.5 119 C204.5 112, 204.5 108, 209 108 Z"
                fill={catInk}
              />
            </g>
          ) : (
            <>
              {/* Right Forelimb resting or subtly lifted in quiet celebration */}
              <g className={isFinished ? 'lofi-arm-celebrate' : 'lofi-arm-rest-r'}>
                <path
                  d="M209 108 C216 108, 219.5 117, 219 131 C218.5 138, 214 142.5, 207 142.5 C201 142.5, 198 138.5, 199.5 133.5 C201 129, 203 125.5, 202.5 117 C202 111, 204.5 108, 209 108 Z"
                  fill={catInk}
                />
              </g>

              {/* Shorter, Chunky Resting Pencil beside the Notebook */}
              <g transform="translate(245, 146) rotate(22)">
                <rect
                  x="0"
                  y="0"
                  width="5"
                  height="3.5"
                  rx="2"
                  fill="var(--ds-bg-selected)"
                />
                <rect
                  x="0"
                  y="2.5"
                  width="5"
                  height="14"
                  rx="2.2"
                  fill="var(--ds-text-secondary)"
                />
                <path
                  d="M0.4 16 H4.6 L3.1 20 Q2.5 21 1.9 20 Z"
                  fill={catInk}
                />
              </g>
            </>
          )}
        </g>
      </svg>
    </div>
  );
}
