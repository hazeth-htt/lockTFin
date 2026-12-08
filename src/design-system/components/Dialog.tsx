import { useEffect, useId, type ReactNode } from 'react';
import { IconButton } from '../icons';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  titleBadge?: ReactNode;
  description?: string;
  maxWidth?: 'sm' | 'md' | 'lg';
  footer?: ReactNode;
  children: ReactNode;
}

const WIDTH_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'max-w-[420px]',
  md: 'max-w-[520px]',
  lg: 'max-w-[640px]',
};

const OPEN_DIALOG_STACK: string[] = [];

export function Dialog({
  open,
  onClose,
  title,
  titleBadge,
  description,
  maxWidth = 'md',
  footer,
  children,
}: DialogProps) {
  const dialogId = useId();
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;
    OPEN_DIALOG_STACK.push(dialogId);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && OPEN_DIALOG_STACK[OPEN_DIALOG_STACK.length - 1] === dialogId) {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      const idx = OPEN_DIALOG_STACK.lastIndexOf(dialogId);
      if (idx !== -1) OPEN_DIALOG_STACK.splice(idx, 1);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, dialogId]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ds-overlay-backdrop)]"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${WIDTH_CLASSES[maxWidth]} max-h-[88dvh] flex flex-col overflow-hidden rounded-[24px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface)] shadow-[var(--ds-shadow-dialog)]`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--ds-border-subtle)] px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2
                id={titleId}
                className="text-[18px] font-semibold tracking-[-0.01em] text-[var(--ds-text-primary)]"
              >
                {title}
              </h2>
              {titleBadge}
            </div>
            {description && (
              <p id={descId} className="mt-1 text-[13px] text-[var(--ds-text-secondary)]">
                {description}
              </p>
            )}
          </div>
          <IconButton icon="close" label="Đóng hộp thoại" onClick={onClose} />
        </div>

        <div className="overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-[var(--ds-border-subtle)] bg-[var(--ds-bg-surface-secondary)] px-6 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
