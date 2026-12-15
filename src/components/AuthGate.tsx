import { useEffect, useState, type CSSProperties } from 'react';
import appLogo from '../assets/app-logo.png';
import {
  Button,
  Card,
  Checkbox,
  Icon,
  IconButton,
  TextInput,
  useTheme,
} from '../design-system';
import { isTauriRuntime } from '../lib/runtime';
import {
  getRememberMePreference,
  getRememberedEmail,
  getSupabaseClient,
  isSupabaseConfigured,
  setRememberMePreference,
  setRememberedEmail,
} from '../lib/supabase';

const FLAME_EMBERS: Array<{ left: string; dx: string; dur: string; delay: string; size: string }> = [
  { left: '40%', dx: '-10px', dur: '3.2s', delay: '0s', size: 'h-1.5 w-1.5' },
  { left: '52%', dx: '8px', dur: '3.8s', delay: '0.8s', size: 'h-2 w-2' },
  { left: '64%', dx: '-6px', dur: '3.0s', delay: '1.6s', size: 'h-1.5 w-1.5' },
  { left: '74%', dx: '12px', dur: '4.0s', delay: '2.3s', size: 'h-1.5 w-1.5' },
  { left: '58%', dx: '-9px', dur: '3.5s', delay: '0.4s', size: 'h-1.5 w-1.5' },
];

export type AuthMode = 'signin' | 'signup' | 'forgot' | 'recovery';

interface AuthGateProps {
  initialMode?: AuthMode;
  onRecoveryComplete?: () => void;
}

export function AuthGate({
  initialMode = 'signin',
  onRecoveryComplete,
}: AuthGateProps) {
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState(() => getRememberedEmail());
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => getRememberMePreference());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'info'; text: string } | null>(null);

  useEffect(() => {
    if (initialMode === 'recovery') {
      setMode('recovery');
      setPassword('');
      setConfirmPassword('');
      setMessage(null);
    }
  }, [initialMode]);

  const isTauri = isTauriRuntime();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setBusy(true);
    setMessage(null);
    try {
      const normalizedEmail = email.trim();
      if (mode === 'signin') {
        setRememberMePreference(rememberMe);
        setRememberedEmail(rememberMe ? normalizedEmail : null);
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) throw error;
      } else if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
        });
        if (error) throw error;
        setMessage({
          type: 'info',
          text: 'Đã tạo tài khoản! Kiểm tra email để xác nhận (nếu project bật Confirm Email), sau đó đăng nhập.',
        });
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
        });
        if (error) throw error;
        setMessage({
          type: 'info',
          text: 'Đã gửi liên kết đặt lại mật khẩu tới email của bạn. Hãy kiểm tra hộp thư (kể cả mục Spam).',
        });
      } else {
        if (password.length < 6) {
          throw new Error('Mật khẩu mới cần tối thiểu 6 ký tự.');
        }
        if (password !== confirmPassword) {
          throw new Error('Mật khẩu xác nhận không khớp.');
        }
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setPassword('');
        setConfirmPassword('');
        setMessage({
          type: 'info',
          text: 'Đã cập nhật mật khẩu mới thành công!',
        });
        onRecoveryComplete?.();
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
              {mode === 'forgot' && (
                <div className="text-center">
                  <h2 className="text-[16px] font-semibold text-[var(--ds-text-primary)]">
                    Quên mật khẩu
                  </h2>
                  <p className="mt-1 text-[12.5px] text-[var(--ds-text-muted)]">
                    Nhập email của bạn để nhận liên kết đặt lại mật khẩu.
                  </p>
                </div>
              )}

              {mode === 'recovery' && (
                <div className="text-center">
                  <h2 className="text-[16px] font-semibold text-[var(--ds-text-primary)]">
                    Đặt lại mật khẩu mới
                  </h2>
                  <p className="mt-1 text-[12.5px] text-[var(--ds-text-muted)]">
                    Nhập mật khẩu mới cho tài khoản của bạn.
                  </p>
                </div>
              )}

              {mode !== 'recovery' && (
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
              )}

              {mode !== 'forgot' && (
                <TextInput
                  label={mode === 'recovery' ? 'Mật khẩu mới' : 'Mật khẩu'}
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  leftIcon="lock"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="ds-transition-fast inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--ds-text-muted)] cursor-pointer hover:bg-[var(--ds-bg-surface-hover)] hover:text-[var(--ds-text-primary)]"
                    >
                      <Icon name={showPassword ? 'eye-off' : 'eye'} size="sm" />
                    </button>
                  }
                />
              )}

              {mode === 'recovery' && (
                <TextInput
                  label="Xác nhận mật khẩu mới"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  leftIcon="lock"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  autoComplete="new-password"
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      title={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="ds-transition-fast inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--ds-text-muted)] cursor-pointer hover:bg-[var(--ds-bg-surface-hover)] hover:text-[var(--ds-text-primary)]"
                    >
                      <Icon name={showConfirmPassword ? 'eye-off' : 'eye'} size="sm" />
                    </button>
                  }
                />
              )}

              {mode === 'signin' && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                  <Checkbox
                    shape="rounded"
                    size="sm"
                    checked={rememberMe}
                    onChange={(checked) => {
                      setRememberMe(checked);
                      setRememberMePreference(checked);
                    }}
                    label="Ghi nhớ đăng nhập"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setMessage(null);
                    }}
                    className="text-[13px] font-medium text-[var(--ds-text-secondary)] underline-offset-2 cursor-pointer hover:text-[var(--ds-text-primary)] hover:underline"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
              )}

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
                    : mode === 'signup'
                      ? 'Đăng ký'
                      : mode === 'forgot'
                        ? 'Gửi liên kết đặt lại'
                        : 'Cập nhật mật khẩu'}
              </Button>

              {mode === 'forgot' ? (
                <p className="text-center text-[13px] text-[var(--ds-text-muted)]">
                  Nhớ lại mật khẩu?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setMessage(null);
                    }}
                    className="font-semibold text-[var(--ds-text-primary)] underline-offset-2 cursor-pointer hover:underline"
                  >
                    Quay lại đăng nhập
                  </button>
                </p>
              ) : mode === 'recovery' ? (
                <p className="text-center text-[13px] text-[var(--ds-text-muted)]">
                  <button
                    type="button"
                    onClick={() => {
                      onRecoveryComplete?.();
                    }}
                    className="font-semibold text-[var(--ds-text-primary)] underline-offset-2 cursor-pointer hover:underline"
                  >
                    Bỏ qua, tiếp tục vào ứng dụng
                  </button>
                </p>
              ) : (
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
              )}
            </form>
          )}
        </div>
      </Card>
    </div>
  );
}
