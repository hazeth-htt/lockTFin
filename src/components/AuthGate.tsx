import { useState, type CSSProperties } from 'react';
import appLogo from '../assets/app-logo.png';
import {
  Button,
  Card,
  IconButton,
  TextInput,
  useTheme,
} from '../design-system';
import { isTauriRuntime } from '../lib/runtime';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';

const FLAME_EMBERS: Array<{ left: string; dx: string; dur: string; delay: string; size: string }> = [
  { left: '40%', dx: '-10px', dur: '3.2s', delay: '0s', size: 'h-1.5 w-1.5' },
  { left: '52%', dx: '8px', dur: '3.8s', delay: '0.8s', size: 'h-2 w-2' },
  { left: '64%', dx: '-6px', dur: '3.0s', delay: '1.6s', size: 'h-1.5 w-1.5' },
  { left: '74%', dx: '12px', dur: '4.0s', delay: '2.3s', size: 'h-1.5 w-1.5' },
  { left: '58%', dx: '-9px', dur: '3.5s', delay: '0.4s', size: 'h-1.5 w-1.5' },
];

export function AuthGate() {
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'info'; text: string } | null>(null);

  const isTauri = isTauriRuntime();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setBusy(true);
    setMessage(null);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMessage({
          type: 'info',
          text: 'Đã tạo tài khoản! Kiểm tra email để xác nhận (nếu project bật Confirm Email), sau đó đăng nhập.',
        });
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể xác thực tài khoản.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-tauri-drag-region={isTauri ? true : undefined}
      className="ds-workspace-bg relative flex min-h-dvh flex-col items-center justify-center overflow-y-auto px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))] text-[var(--ds-text-primary)]"
    >
      <div className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top))] sm:right-5 sm:top-5">
        <IconButton
          icon={theme === 'light' ? 'moon' : 'sun'}
          label={theme === 'light' ? 'Chuyển sang Dark mode' : 'Chuyển sang Light mode'}
          variant="secondary"
          onClick={toggleTheme}
        />
      </div>

      <Card padding="lg" radius="xl" className="w-full max-w-[400px]">
        <div className="flex justify-center">
          <div className="relative flex h-44 w-44 items-center justify-center">
            {/* Continuous burning flame behind the logo — base flush with cat's bottom edge (16.8%) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-[16.8%] top-0 flex items-end justify-center"
            >
              {/* Layered sinuous animated SVG flames hard-clipped flat at y=180 */}
              <svg
                viewBox="0 0 200 180"
                preserveAspectRatio="xMidYMax meet"
                className="relative h-full w-full overflow-visible"
                fill="none"
              >
                <defs>
                  <clipPath id="flameBaseClip">
                    <rect x="-80" y="-80" width="360" height="260" />
                  </clipPath>
                  <linearGradient id="flameOuterGrad" x1="100" y1="8" x2="100" y2="180" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#fb923c" />
                    <stop offset="45%" stopColor="#f97316" />
                    <stop offset="100%" stopColor="#dc2626" />
                  </linearGradient>
                  <linearGradient id="flameMidGrad" x1="100" y1="36" x2="100" y2="180" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#fde047" />
                    <stop offset="55%" stopColor="#fb923c" />
                    <stop offset="100%" stopColor="#ea580c" />
                  </linearGradient>
                  <linearGradient id="flameCoreGrad" x1="100" y1="78" x2="100" y2="180" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#fef9c3" />
                    <stop offset="100%" stopColor="#facc15" />
                  </linearGradient>
                </defs>

                {/* Rounded, plump stylized flame tongues anchored cleanly inside cat's base (x=78..149) */}
                <g clipPath="url(#flameBaseClip)">
                  {/* Left soft rounded flame lobe */}
                  <g className="flame-tongue-l" opacity="0.88">
                    <path
                      d="M80 180C60 164 52 136 60 108C66 88 80 72 88 80C98 90 106 116 106 144C106 160 102 172 98 180H80Z"
                      fill="url(#flameOuterGrad)"
                    />
                  </g>

                  {/* Right soft rounded flame lobe */}
                  <g className="flame-tongue-r" opacity="0.88">
                    <path
                      d="M128 180C124 168 122 146 126 120C130 96 142 74 152 78C164 84 174 110 168 140C164 158 156 170 148 180H128Z"
                      fill="url(#flameOuterGrad)"
                    />
                  </g>

                  {/* Main outer rounded flame */}
                  <g className="flame-outer" opacity="0.92">
                    <path
                      d="M78 180C62 162 58 130 70 102C76 88 84 78 90 78C96 78 98 86 100 92C102 64 110 34 122 30C134 26 144 52 146 82C152 76 158 76 162 84C170 102 170 134 158 160C154 168 151 174 148 180H78Z"
                      fill="url(#flameOuterGrad)"
                    />
                  </g>

                  {/* Middle plump flame */}
                  <g className="flame-mid" opacity="0.94">
                    <path
                      d="M86 180C74 164 72 136 82 112C88 98 96 90 102 94C106 96 108 102 110 106C112 80 118 56 126 54C136 52 142 74 142 98C148 94 152 96 154 104C158 122 156 148 146 168C144 174 142 178 140 180H86Z"
                      fill="url(#flameMidGrad)"
                    />
                  </g>

                  {/* Soft round inner core */}
                  <g className="flame-core">
                    <path
                      d="M96 180C88 166 88 144 98 126C106 110 116 98 122 100C130 102 136 122 136 144C136 160 134 172 130 180H96Z"
                      fill="url(#flameCoreGrad)"
                    />
                  </g>
                </g>
              </svg>

              {/* Rising embers */}
              {FLAME_EMBERS.map((ember, idx) => (
                <span
                  key={idx}
                  style={
                    {
                      left: ember.left,
                      '--ember-dx': ember.dx,
                      '--ember-dur': ember.dur,
                      '--ember-delay': ember.delay,
                    } as CSSProperties
                  }
                  className={`flame-ember absolute bottom-6 rounded-full bg-amber-400 ${ember.size}`}
                />
              ))}
            </div>

            {/* White backing patch behind cat's eyes & nose so flame doesn't bleed through */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-[44.5%] top-[51.5%] z-[5] h-[11.5%] w-[26%] rounded-full bg-white dark:bg-[var(--ds-bg-surface)]"
            />

            {/* Main Logo */}
            <img
              src={appLogo}
              alt="LOCK TF IN"
              className="relative z-10 h-44 w-44 shrink-0 object-contain mix-blend-multiply dark:invert dark:mix-blend-screen"
            />
          </div>
        </div>

        <div className="mt-4">
          {!isSupabaseConfigured ? (
            <div className="rounded-[12px] bg-[var(--ds-status-danger-soft)] p-3.5 text-[13px] leading-relaxed text-[var(--ds-status-danger)]">
              Bản build này thiếu cấu hình kết nối máy chủ (<code className="font-mono">VITE_SUPABASE_URL</code> /{' '}
              <code className="font-mono">VITE_SUPABASE_PUBLISHABLE_KEY</code>).
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <TextInput
                label="Email"
                type="email"
                required
                leftIcon="mail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />

              <TextInput
                label="Mật khẩu"
                type="password"
                required
                minLength={6}
                leftIcon="lock"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              />

              {message && (
                <div
                  role="alert"
                  className={`rounded-[12px] px-3.5 py-2.5 text-[13px] font-medium ${
                    message.type === 'error'
                      ? 'bg-[var(--ds-status-danger-soft)] text-[var(--ds-status-danger)]'
                      : 'bg-[var(--ds-status-success-soft)] text-[var(--ds-status-success)]'
                  }`}
                >
                  {message.text}
                </div>
              )}

              <Button type="submit" variant="primary" size="lg" fullWidth loading={busy}>
                {busy
                  ? 'Đang xử lý...'
                  : mode === 'signin'
                    ? 'Đăng nhập'
                    : 'Đăng ký'}
              </Button>

              <p className="text-center text-[13px] text-[var(--ds-text-muted)]">
                {mode === 'signin' ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                    setMessage(null);
                  }}
                  className="font-semibold text-[var(--ds-text-primary)] underline-offset-2 cursor-pointer hover:underline"
                >
                  {mode === 'signin' ? 'Đăng ký' : 'Đăng nhập'}
                </button>
              </p>
            </form>
          )}
        </div>
      </Card>
    </div>
  );
}
