import { useState } from 'react';
import {
  Button,
  Card,
  Icon,
  IconButton,
  SegmentedControl,
  TextInput,
  useTheme,
} from '../design-system';
import { isTauriRuntime } from '../lib/runtime';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';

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
      className="relative flex min-h-dvh flex-col items-center justify-center bg-[var(--ds-bg-canvas)] p-4 text-[var(--ds-text-primary)]"
    >
      <div className="absolute right-5 top-5">
        <IconButton
          icon={theme === 'light' ? 'moon' : 'sun'}
          label={theme === 'light' ? 'Chuyển sang Dark mode' : 'Chuyển sang Light mode'}
          variant="secondary"
          onClick={toggleTheme}
        />
      </div>

      <Card padding="lg" radius="xl" className="w-full max-w-[400px]">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--ds-accent-soft)] text-[var(--ds-accent-primary)]">
              <Icon name="lightning" size="sm" />
            </span>
            <span className="text-[14px] font-semibold tracking-tight text-[var(--ds-text-primary)]">
              LOCK TF IN
            </span>
          </div>

          <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.02em] text-[var(--ds-text-primary)]">
            {mode === 'signin' ? 'Đăng nhập để tiếp tục' : 'Tạo tài khoản mới'}
          </h1>
          <p className="text-[14px] text-[var(--ds-text-secondary)]">
            Quản lý lịch trình, dự án và đầu việc mỗi ngày.
          </p>
        </div>

        <div className="mt-5">
          {!isSupabaseConfigured ? (
            <div className="rounded-[12px] bg-[var(--ds-status-danger-soft)] p-3.5 text-[13px] leading-relaxed text-[var(--ds-status-danger)]">
              Bản build này thiếu cấu hình kết nối máy chủ (<code className="font-mono">VITE_SUPABASE_URL</code> /{' '}
              <code className="font-mono">VITE_SUPABASE_PUBLISHABLE_KEY</code>).
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <SegmentedControl<'signin' | 'signup'>
                fullWidth
                ariaLabel="Chế độ xác thực"
                value={mode}
                onChange={(next) => {
                  setMode(next);
                  setMessage(null);
                }}
                options={[
                  { value: 'signin', label: 'Đăng nhập' },
                  { value: 'signup', label: 'Đăng ký' },
                ]}
              />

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
                    : 'Tạo tài khoản'}
              </Button>
            </form>
          )}
        </div>
      </Card>
    </div>
  );
}
