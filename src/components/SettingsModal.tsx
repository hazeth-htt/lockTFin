import { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Button,
  Dialog,
  Divider,
  Stack,
  Toggle,
  useTheme,
} from '../design-system';
import {
  getNotificationsEnabled,
  isSystemNotificationSupported,
  requestNotificationPermission,
  setNotificationsEnabled,
} from '../lib/runtime';
import { getSupabaseClient } from '../lib/supabase';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  user: User;
}

export function SettingsModal({ open, onClose, user }: SettingsModalProps) {
  const { theme, toggleTheme } = useTheme();
  const [notificationsOn, setNotificationsOn] = useState<boolean>(() =>
    getNotificationsEnabled()
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const notificationsSupported = isSystemNotificationSupported();

  const accountInitial = (user.email?.trim()[0] ?? 'U').toUpperCase();

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      setStatusMsg(error.message || 'Không thể đăng xuất lúc này.');
      return;
    }
    onClose();
  };

  const handleToggleNotifications = async (next: boolean) => {
    setStatusMsg(null);
    if (!next) {
      setNotificationsEnabled(false);
      setNotificationsOn(false);
      return;
    }
    const granted = await requestNotificationPermission();
    setNotificationsEnabled(true);
    setNotificationsOn(true);
    if (!granted) {
      setStatusMsg('Chưa được cấp quyền thông báo trên thiết bị này.');
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Tài khoản & Cài đặt"
      maxWidth="sm"
      mobileSheet
    >
      <Stack gap={4}>
        {/* Account Section */}
        <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)]/60 p-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--ds-accent-strong)] text-[15px] font-semibold text-[var(--ds-accent-foreground)]"
            >
              {accountInitial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold text-[var(--ds-text-primary)]">
                {user.email}
              </p>
              <p className="text-[12px] text-[var(--ds-text-muted)]">
                Đang đồng bộ dữ liệu
              </p>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            leftIcon="sign-out"
            onClick={handleSignOut}
          >
            Đăng xuất
          </Button>
        </div>

        {/* User Preferences */}
        <div className="flex flex-col rounded-[16px] border border-[var(--ds-border-default)]">
          <div className="p-3.5">
            <Toggle
              className="w-full"
              checked={theme === 'dark'}
              onChange={toggleTheme}
              label="Giao diện tối"
              description="Dịu mắt hơn khi làm việc buổi tối"
            />
          </div>

          <Divider />

          <div className="p-3.5">
            <Toggle
              className="w-full"
              checked={notificationsSupported && notificationsOn}
              disabled={!notificationsSupported}
              onChange={(next) => void handleToggleNotifications(next)}
              label="Bật thông báo"
              description={
                notificationsSupported
                  ? undefined
                  : 'Thiết bị này chỉ nhắc việc khi bạn đang mở ứng dụng.'
              }
            />
          </div>
        </div>

        {statusMsg && (
          <div
            role="status"
            className="rounded-[12px] bg-[var(--ds-accent-soft)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--ds-accent-text)]"
          >
            {statusMsg}
          </div>
        )}
      </Stack>
    </Dialog>
  );
}
