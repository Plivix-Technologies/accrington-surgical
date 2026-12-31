import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EXPO_EASE } from './MotionPrimitives.tsx';

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface CustomSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  leadingIcon?: React.ReactNode;
  variant?: 'default' | 'compact' | 'dark';
  align?: 'left' | 'right';
  className?: string;
  menuClassName?: string;
  ariaLabel?: string;
}

export function CustomSelect({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select option',
  leadingIcon,
  variant = 'default',
  align = 'left',
  className = '',
  menuClassName = '',
  ariaLabel,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const listId = useId();

  const selected = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const triggerStyles =
    variant === 'dark'
      ? 'h-8 pl-2.5 pr-2 rounded-full bg-transparent text-[11px] font-mono text-[#D6E6F7] hover:text-white hover:bg-white/10'
      : variant === 'compact'
        ? 'h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs font-medium text-[#0A1E33] hover:border-[#0A6AB8]/60 shadow-[0_1px_2px_rgba(10,30,51,0.04)]'
        : 'h-10 px-3 rounded-lg border border-[#C6D3E3] bg-white text-sm text-[#0A1E33] hover:border-[#0A6AB8]/60 shadow-[0_1px_2px_rgba(10,30,51,0.04)]';

  const openRing =
    variant === 'dark'
      ? open
        ? 'bg-white/14 text-white'
        : ''
      : open
        ? 'border-[#0A6AB8] ring-2 ring-[#0A6AB8]/15'
        : '';

  return (
    <div ref={rootRef} className={`relative ${variant === 'dark' ? 'inline-block' : 'w-full'} ${className}`}>
      <button
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full inline-flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${triggerStyles} ${openRing}`}
      >
        <span className="inline-flex items-center gap-2 min-w-0 truncate">
          {leadingIcon && <span className="shrink-0 flex items-center">{leadingIcon}</span>}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
            variant === 'dark' ? 'text-[#CBE7FF]/80' : 'text-[#64748B]'
          } ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listId}
            role="listbox"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: EXPO_EASE }}
            className={`absolute z-50 mt-1.5 max-h-64 min-w-[max(100%,11rem)] overflow-y-auto rounded-xl border border-[#D4DEEA] bg-white p-1.5 shadow-[0_18px_40px_-14px_rgba(7,35,68,0.28)] ${
              align === 'right' ? 'right-0' : 'left-0'
            } ${menuClassName}`}
          >
            {options.map((option) => {
              const active = option.value === value;
              return (
                <li key={option.value} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EEF4FB] text-[#0B4C8C] font-semibold'
                        : 'text-[#0A1E33] hover:bg-[#F3F6FA]'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{option.label}</span>
                      {option.hint && (
                        <span className="block text-[11px] font-normal text-[#64748B] truncate">
                          {option.hint}
                        </span>
                      )}
                    </span>
                    {active && <Check className="w-3.5 h-3.5 text-[#0A6AB8] shrink-0" />}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
