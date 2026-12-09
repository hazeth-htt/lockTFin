import { useEffect, useId, useRef, type ReactNode } from 'react';
import { IconButton } from '../icons';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  titleBadge?: ReactNode;
  description?: string;
  maxWidth?: 'sm' | 'md' | 'lg';
  mobileSheet?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}

const WIDTH_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'max-w-[420px]',
  md: 'max-w-[520px]',
  lg: 'max-w-[640px]',
};

const OPEN_DIALOG_STACK: string[] = [];
let SAVED_BODY_OVERFLOW: string | null = null;

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function Dialog({
  open,
  onClose,
  title,
  titleBadge,
  description,
  maxWidth = 'md',
  mobileSheet = false,
  footer,
  children,
}: DialogProps) {
  const dialogId = useId();
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (OPEN_DIALOG_STACK.length === 0) {
      SAVED_BODY_OVERFLOW = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    OPEN_DIALOG_STACK.push(dialogId);

    // Move focus into the dialog if nothing inside it already has focus
    const rafId = window.requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) return;
      if (panel.contains(document.activeElement)) return;
      const focusables = panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        panel.focus();
      }
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (OPEN_DIALOG_STACK[OPEN_DIALOG_STACK.length - 1] !== dialogId) return;

      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab') {
        const panel = panelRef.current;
        if (!panel) return;
        const focusables = Array.from(
          panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          e.preventDefault();
          panel.focus();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (e.shiftKey) {
          if (active === first || !panel.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last || !panel.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      const idx = OPEN_DIALOG_STACK.lastIndexOf(dialogId);
      if (idx !== -1) OPEN_DIALOG_STACK.splice(idx, 1);
      if (OPEN_DIALOG_STACK.length === 0 && SAVED_BODY_OVERFLOW !== null) {
        document.body.style.overflow = SAVED_BODY_OVERFLOW;
        SAVED_BODY_OVERFLOW = null;
      }
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocusRef.current && document.contains(previousFocusRef.current)) {
        previousFocusRef.current.focus();
      }
    };
  }, [open, dialogId]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center bg-[var(--ds-overlay-backdrop)] ${
        mobileSheet
          ? 'items-end p-0 sm:items-center sm:p-4'
          : 'items-center p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-[calc(0.75rem+env(safe-area-inset-top))] sm:p-4'
      }`}
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${WIDTH_CLASSES[maxWidth]} flex flex-col overflow-hidden border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-elevated)] shadow-[var(--ds-shadow-dialog)] focus:outline-none ${
          mobileSheet
            ? 'max-h-[90dvh] rounded-t-[24px] rounded-b-none border-b-0 pb-[env(safe-area-inset-bottom)] sm:max-h-[86dvh] sm:rounded-[20px] sm:border-b sm:pb-0'
            : 'max-h-[86dvh] rounded-[20px]'
        }`}
      >
        {mobileSheet && (
          <div className="flex justify-center pt-2.5 pb-0.5 sm:hidden" aria-hidden="true">
            <span className="h-1 w-9 rounded-full bg-[var(--ds-border-strong)]" />
          </div>
        )}

        <div className="flex items-start justify-between gap-4 border-b border-[var(--ds-border-subtle)] px-4 py-3 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2
                id={titleId}
                className="font-display text-[19px] sm:text-[21px] font-semibold leading-[1.2] tracking-[-0.015em] text-[var(--ds-text-primary)]"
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

        <div className="overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-[var(--ds-border-subtle)] bg-[var(--ds-bg-surface-secondary)] px-4 py-3 sm:px-6 sm:py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
