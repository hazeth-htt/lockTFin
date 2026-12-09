import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, IconButton, type IconName } from '../icons';

export interface DropdownMenuItem {
  id: string;
  label: string;
  icon?: IconName;
  tone?: 'default' | 'danger';
  onSelect: () => void;
}

export interface DropdownMenuProps {
  items: DropdownMenuItem[];
  triggerLabel?: string;
  triggerVariant?: 'default' | 'on-mesh';
  align?: 'left' | 'right';
}

interface MenuCoords {
  top: number;
  left: number;
}

export function DropdownMenu({
  items,
  triggerLabel = 'Tùy chọn',
  triggerVariant = 'default',
  align = 'right',
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const updatePosition = () => {
    const triggerEl = triggerRef.current ?? containerRef.current;
    if (!triggerEl) return;
    const rect = triggerEl.getBoundingClientRect();
    const menuWidth = menuRef.current?.offsetWidth || 184;
    const menuHeight = menuRef.current?.offsetHeight || items.length * 38 + 16;
    const gap = 6;
    const margin = 8;

    let left = align === 'right' ? rect.right - menuWidth : rect.left;
    left = Math.max(margin, Math.min(left, window.innerWidth - menuWidth - margin));

    let top = rect.bottom + gap;
    if (top + menuHeight > window.innerHeight - margin && rect.top - gap - menuHeight >= margin) {
      top = rect.top - gap - menuHeight;
    }

    setCoords({ top, left });
  };

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    updatePosition();
    // Re-measure once menu DOM is mounted with exact height/width
    const rafId = window.requestAnimationFrame(() => {
      updatePosition();
      itemRefs.current[0]?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [open, align, items.length]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === 'Tab') {
        setOpen(false);
      }
    };
    const onScrollOrResize = () => {
      setOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [open]);

  const handleMenuKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      itemRefs.current[(index + 1) % items.length]?.focus({ preventScroll: true });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      itemRefs.current[(index - 1 + items.length) % items.length]?.focus({ preventScroll: true });
    } else if (e.key === 'Home') {
      e.preventDefault();
      itemRefs.current[0]?.focus({ preventScroll: true });
    } else if (e.key === 'End') {
      e.preventDefault();
      itemRefs.current[items.length - 1]?.focus({ preventScroll: true });
    }
  };

  return (
    <div ref={containerRef} className="relative inline-flex">
      {triggerVariant === 'on-mesh' ? (
        <button
          ref={triggerRef}
          type="button"
          aria-label={triggerLabel}
          title={triggerLabel}
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((v) => !v)}
          className="ds-transition-fast inline-flex h-[28px] w-[28px] items-center justify-center rounded-[8px] text-[var(--mesh-fg)] cursor-pointer hover:bg-white/20"
        >
          <Icon name="more" size="sm" tone="inherit" />
        </button>
      ) : (
        <span
          ref={(el) => {
            triggerRef.current = el?.querySelector('button') ?? null;
          }}
        >
          <IconButton
            icon="more"
            label={triggerLabel}
            size="sm"
            aria-expanded={open}
            aria-haspopup="menu"
            onClick={() => setOpen((v) => !v)}
          />
        </span>
      )}

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={triggerLabel}
            style={{
              position: 'fixed',
              top: coords ? `${coords.top}px` : '-9999px',
              left: coords ? `${coords.left}px` : '-9999px',
              visibility: coords ? 'visible' : 'hidden',
            }}
            className="z-50 min-w-[184px] rounded-[14px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-elevated)] p-1.5 shadow-[var(--ds-shadow-popover)]"
          >
            {items.map((item, idx) => (
              <button
                key={item.id}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                type="button"
                role="menuitem"
                onKeyDown={(e) => handleMenuKeyDown(e, idx)}
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
                className={`ds-transition-fast flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[13px] font-medium cursor-pointer ${
                  item.tone === 'danger'
                    ? 'text-[var(--ds-status-danger)] hover:bg-[var(--ds-status-danger-soft)]'
                    : 'text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-surface-hover)]'
                }`}
              >
                {item.icon && <Icon name={item.icon} size="sm" />}
                <span>{item.label}</span>
              </button>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}
