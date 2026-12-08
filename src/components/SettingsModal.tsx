import { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Badge,
  Button,
  Dialog,
  Divider,
  Icon,
  Stack,
  Toggle,
  useTheme,
} from '../design-system';
import { isTauriRuntime, sendDesktopNotification } from '../lib/runtime';
import { getSupabaseClient } from '../lib/supabase';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  user: User;
  onExportBackup: () => string;
}

export function SettingsModal({ open, onClose, user, onExportBackup }: SettingsModalProps) {
  const { theme, toggleTheme } = useTheme();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const isTauri = isTauriRuntime();

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    onClose();
  };

  const handleTestNotification = async () => {
    const ok = await sendDesktopNotification(
      'LOCK TF IN',
      'Thông báo nhắc việc trên macOS đang hoạt động tốt!'
    );
    setStatusMsg(
      ok
        ? 'Đã gửi thông báo thử trên macOS!'
        : 'Trình duyệt/WebView chưa được cấp quyền thông báo.'
    );
  };

  const handleExport = () => {
    const json = onExportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lock-tf-in-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Đã tải file sao lưu JSON.');
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Tài khoản & Cài đặt"
      maxWidth="sm"
    >
      <Stack gap={4}>
        <div className="flex items-center gap-3 rounded-[16px] border border-[var(--ds-border-subtle)] bg-[var(--ds-bg-surface-secondary)] p-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--ds-accent-soft)] text-[var(--ds-accent-primary)]">
            <Icon name="desktop" size="md" />
          </span>
          <div className="min-w-0">
            <p className="text-[14px] font-medium text-[var(--ds-text-primary)]">
              {isTauri ? 'LOCK TF IN · macOS' : 'LOCK TF IN · Desktop'}
            </p>
          </div>
        </div>

        <div className="rounded-[16px] border border-[var(--ds-border-default)] p-3.5">
          <p className="text-[12px] font-medium text-[var(--ds-text-muted)]">
            Tài khoản
          </p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <Badge tone="success" icon="check-ring" className="max-w-[210px] truncate">
              {user.email}
            </Badge>
            <Button variant="secondary" size="sm" leftIcon="sign-out" onClick={handleSignOut}>
              Đăng xuất
            </Button>
          </div>
        </div>

        <div className="rounded-[16px] border border-[var(--ds-border-default)] p-3.5">
          <Toggle
            checked={theme === 'dark'}
            onChange={toggleTheme}
            label="Giao diện tối (Dark Mode)"
            description="Chuyển đổi bảng màu semantic cho môi trường thiếu sáng"
          />
        </div>

        <Divider />

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button variant="secondary" leftIcon="bell" onClick={handleTestNotification}>
            Test thông báo Mac
          </Button>
          <Button variant="secondary" leftIcon="download" onClick={handleExport}>
            Sao lưu (.json)
          </Button>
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
