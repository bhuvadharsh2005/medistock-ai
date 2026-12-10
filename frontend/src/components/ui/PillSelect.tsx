import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MaterialIcon } from '../MaterialIcon';

export interface SelectOption {
  readonly value: string;
  readonly label: string;
  readonly subtitle?: string;
}

export interface PillSelectProps {
  readonly id?: string;
  readonly ariaLabel: string;
  readonly value: string;
  readonly options: readonly SelectOption[];
  readonly onChange: (value: string) => void;
  readonly variant?: 'pill' | 'field';
  readonly className?: string;
  readonly align?: 'left' | 'right';
}

export const PillSelect: React.FC<PillSelectProps> = ({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  variant = 'pill',
  className = '',
  align = 'left',
}) => {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left?: number; right?: number; minWidth: number }>({
    top: 0,
    left: 0,
    minWidth: 220,
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  const selectedOption = options.find((o) => o.value === value) ?? options[0];

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const minWidth = variant === 'field' ? rect.width : Math.max(220, rect.width);
    if (align === 'right') {
      setMenuPos({
        top: rect.bottom + 6,
        right: Math.max(8, window.innerWidth - rect.right),
        minWidth,
      });
    } else {
      setMenuPos({
        top: rect.bottom + 6,
        left: Math.min(rect.left, Math.max(8, window.innerWidth - minWidth - 8)),
        minWidth,
      });
    }
  }, [align, variant]);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const handleScrollOrResize = () => updatePosition();
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const triggerClasses =
    variant === 'field'
      ? 'w-full px-3.5 py-2 rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface flex items-center justify-between gap-2 hover:border-light-primary/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary transition-colors duration-150'
      : 'pl-3.5 pr-3 py-2 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50 text-label-md text-light-on-surface flex items-center justify-between gap-2 hover:bg-light-surface-container hover:border-light-primary/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary transition-colors duration-150';

  const menu = open ? (
    <ul
      ref={menuRef}
      role="listbox"
      aria-label={ariaLabel}
      style={{
        position: 'fixed',
        top: `${menuPos.top}px`,
        left: menuPos.left !== undefined ? `${menuPos.left}px` : undefined,
        right: menuPos.right !== undefined ? `${menuPos.right}px` : undefined,
        minWidth: `${menuPos.minWidth}px`,
        zIndex: 9999,
      }}
      className="max-h-72 overflow-y-auto rounded-md bg-light-surface-container-lowest border border-light-outline-variant/70 shadow-2xl p-1.5 flex flex-col gap-0.5"
    >
      {options.map((opt) => {
        const isSelected = opt.value === value;
        return (
          <li key={opt.value}>
            <button
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={`w-full text-left px-3 py-2 rounded-DEFAULT flex items-center justify-between gap-3 transition-colors duration-150 ${
                isSelected
                  ? 'bg-light-primary-container/70 text-light-on-primary-container font-medium'
                  : 'text-light-on-surface hover:bg-light-surface-container'
              }`}
            >
              <div className="flex flex-col min-w-0">
                <span className="text-label-md truncate">{opt.label}</span>
                {opt.subtitle && (
                  <span className="text-label-sm text-light-on-surface-variant truncate">
                    {opt.subtitle}
                  </span>
                )}
              </div>
              {isSelected && (
                <MaterialIcon name="check" className="text-[16px] text-light-primary shrink-0" />
              )}
            </button>
          </li>
        );
      })}
    </ul>
  ) : null;

  return (
    <div ref={containerRef} className={`relative ${variant === 'field' ? 'w-full' : 'inline-block'} ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={triggerClasses}
      >
        <span className="truncate">{selectedOption?.label ?? value}</span>
        <MaterialIcon
          name="expand_more"
          className={`text-[18px] text-light-on-surface-variant shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      {typeof document !== 'undefined' && menu ? createPortal(menu, document.body) : null}
    </div>
  );
};
