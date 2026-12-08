import { useEffect, useRef, useState, type ReactNode } from 'react';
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
  trigger?: ReactNode;
  align?: 'left' | 'right';
}

export function DropdownMenu({
  items,
  triggerLabel = 'Tùy chọn',
  trigger,
  align = 'right',
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-flex">
      {trigger ? (
        <div
          onClick={() => setOpen((v) => !v)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setOpen((v) => !v);
            }
          }}
        >
          {trigger}
        </div>
      ) : (
        <IconButton
          icon="more"
          label={triggerLabel}
          size="sm"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((v) => !v)}
        />
      )}

      {open && (
        <div
          role="menu"
          className={`absolute top-full z-40 mt-1.5 min-w-[176px] rounded-[12px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-elevated)] p-1.5 shadow-[var(--ds-shadow-popover)] ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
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
        </div>
      )}
    </div>
  );
}
