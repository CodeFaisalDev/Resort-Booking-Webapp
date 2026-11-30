'use client';
import React, { useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';

export const ADMIN_INPUT_CLASS =
  'w-full h-10 bg-[#121212] border border-white/[0.09] text-white placeholder-[#6D6D6D] rounded-xl px-3.5 text-xs focus:outline-none focus:border-brand-accent focus:ring-1 focus:ring-brand-accent/30 transition-colors';

export const ADMIN_TOOLBAR_INPUT_CLASS =
  'w-full h-9 bg-[#121212] border border-white/[0.09] text-white placeholder-[#6D6D6D] rounded-xl text-xs focus:outline-none focus:border-brand-accent focus:ring-1 focus:ring-brand-accent/30 transition-colors';

export const ADMIN_SELECT_CLASS =
  'h-9 bg-[#121212] border border-white/[0.09] text-white rounded-xl px-3 text-xs focus:outline-none focus:border-brand-accent transition-colors cursor-pointer';

export const ADMIN_BTN_PRIMARY =
  'h-9 px-4 rounded-xl bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-50 text-white text-[11px] font-bold uppercase tracking-wider shadow-[0_6px_20px_rgba(185,120,79,0.22)] transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap';

export const ADMIN_BTN_SECONDARY =
  'h-9 px-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.09] text-[#E5E5E5] text-[11px] font-semibold uppercase tracking-wider transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap';

export function StatusBadge({
  status,
  size = 'sm',
}: {
  status: string;
  size?: 'xs' | 'sm';
}) {
  const s = (status || '').toUpperCase();
  const isPositive =
    s === 'CONFIRMED' || s === 'COMPLETED' || s === 'AVAILABLE' || s === 'PAID';
  const isAccent = s === 'PENDING' || s === 'OCCUPIED' || s === 'IN_PROGRESS';
  const isInfo = s === 'MAINTENANCE' || s === 'DAY';
  const isNeutral = s === 'NIGHT' || s === 'SWING' || s === 'STAFF';

  const styles = isPositive
    ? 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25'
    : isAccent
      ? 'bg-brand-accent/15 text-[#E8AD86] border-brand-accent/30'
      : isInfo
        ? 'bg-sky-500/12 text-sky-300 border-sky-500/25'
        : isNeutral
          ? 'bg-white/[0.06] text-[#D6D3CE] border-white/15'
          : 'bg-rose-500/12 text-rose-300 border-rose-500/25';

  const dotColor = isPositive
    ? 'bg-emerald-400'
    : isAccent
      ? 'bg-brand-accent'
      : isInfo
        ? 'bg-sky-400'
        : isNeutral
          ? 'bg-[#A0A0A0]'
          : 'bg-rose-400';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-bold border uppercase tracking-wider ${
        size === 'xs' ? 'px-2 py-0.5 text-[9px]' : 'px-2.5 py-0.5 text-[10px]'
      } ${styles}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />
      {status}
    </span>
  );
}

export function AdminPanel({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-[#181818] rounded-2xl border border-white/[0.08] shadow-[0_14px_38px_rgba(0,0,0,0.28)] ${className}`}
    >
      {children}
    </div>
  );
}

export function AdminStatCard({
  label,
  value,
  hint,
  icon,
  tone = 'default',
  barPct,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  tone?: 'default' | 'accent' | 'emerald' | 'rose' | 'sky';
  barPct?: number;
}) {
  const toneStyles = {
    default: {
      border: 'border-white/[0.08] hover:border-white/15',
      iconWrap: 'bg-white/[0.05] text-[#D6D3CE] border-white/[0.08]',
      valColor: 'text-white',
      bar: 'bg-white/60',
    },
    accent: {
      border: 'border-brand-accent/25 hover:border-brand-accent/45',
      iconWrap: 'bg-brand-accent/12 text-brand-accent border-brand-accent/25',
      valColor: 'text-white',
      bar: 'bg-brand-accent',
    },
    emerald: {
      border: 'border-emerald-500/20 hover:border-emerald-500/40',
      iconWrap: 'bg-emerald-500/12 text-emerald-400 border-emerald-500/25',
      valColor: 'text-emerald-300',
      bar: 'bg-emerald-400',
    },
    rose: {
      border: 'border-rose-500/20 hover:border-rose-500/40',
      iconWrap: 'bg-rose-500/12 text-rose-400 border-rose-500/25',
      valColor: 'text-rose-300',
      bar: 'bg-rose-400',
    },
    sky: {
      border: 'border-sky-500/20 hover:border-sky-500/40',
      iconWrap: 'bg-sky-500/12 text-sky-400 border-sky-500/25',
      valColor: 'text-sky-300',
      bar: 'bg-sky-400',
    },
  }[tone];

  return (
    <div
      className={`bg-[#181818] p-4 sm:p-5 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${toneStyles.border}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A8A8A] block truncate">
            {label}
          </span>
          <span
            className={`text-2xl sm:text-[26px] font-semibold font-mono tabular-nums tracking-tight mt-1 block ${toneStyles.valColor}`}
          >
            {value}
          </span>
        </div>
        <div
          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${toneStyles.iconWrap}`}
        >
          {icon}
        </div>
      </div>

      {(hint || typeof barPct === 'number') && (
        <div className="space-y-1.5">
          {typeof barPct === 'number' && (
            <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${toneStyles.bar}`}
                style={{ width: `${Math.min(100, Math.max(0, barPct))}%` }}
              />
            </div>
          )}
          {hint && <span className="text-[11px] text-[#8A8A8A] block truncate">{hint}</span>}
        </div>
      )}
    </div>
  );
}

export function AdminSectionHeader({
  eyebrow,
  title,
  subtitle,
  count,
  actions,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  count?: number | string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="shrink-0 p-5 sm:px-6 sm:py-5 border-b border-white/[0.07] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          {eyebrow && (
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-accent block">
              {eyebrow}
            </span>
          )}
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="font-heading text-xl sm:text-2xl text-white leading-tight">{title}</h2>
            {count !== undefined && (
              <span className="px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.08] text-[10px] font-mono text-[#A0A0A0]">
                {count}
              </span>
            )}
          </div>
          {subtitle && <p className="text-xs text-[#8A8A8A] leading-relaxed">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function AdminSearchInput({
  value,
  onChange,
  placeholder,
  className = '',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <div className={`relative flex-1 min-w-[200px] ${className}`}>
      <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#7A7A7A] pointer-events-none" />
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${ADMIN_TOOLBAR_INPUT_CLASS} pl-9 pr-8`}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A7A7A] hover:text-white cursor-pointer p-0.5"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export function AdminFilterPills<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (val: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`h-8 px-3 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              active
                ? 'bg-brand-accent text-white border-brand-accent shadow-[0_4px_14px_rgba(185,120,79,0.28)]'
                : 'bg-white/[0.03] text-[#8A8A8A] border-white/[0.08] hover:text-white hover:border-white/15'
            }`}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={`font-mono text-[9px] px-1.5 py-0.2 rounded-full ${
                  active ? 'bg-black/20 text-white' : 'bg-white/[0.06] text-[#A0A0A0]'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function AdminEmptyState({
  icon,
  title,
  description,
  onReset,
  resetLabel = 'Reset Filters',
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  onReset?: () => void;
  resetLabel?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 border border-dashed border-white/[0.09] rounded-2xl bg-[#131313]/60 my-2">
      <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#8A8A8A] mb-3.5">
        {icon}
      </div>
      <h3 className="font-heading text-lg text-white mb-1">{title}</h3>
      <p className="text-xs text-[#8A8A8A] max-w-sm leading-relaxed mb-5">{description}</p>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {onReset && (
          <button type="button" onClick={onReset} className={ADMIN_BTN_SECONDARY}>
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{resetLabel}</span>
          </button>
        )}
        {action}
      </div>
    </div>
  );
}

export function AdminDeleteConfirm({
  isConfirming,
  loading,
  label = 'Remove',
  onRequestConfirm,
  onConfirm,
  onCancel,
  size = 'sm',
}: {
  isConfirming: boolean;
  loading: boolean;
  label?: string;
  onRequestConfirm: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  size?: 'xs' | 'sm';
}) {
  if (isConfirming) {
    return (
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          disabled={loading}
          onClick={onConfirm}
          className="px-2.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 disabled:opacity-50 text-white text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
        >
          {loading ? 'Removing...' : 'Confirm'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/12 text-[#D6D3CE] text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onRequestConfirm}
      className={`inline-flex items-center gap-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 font-bold uppercase tracking-wider cursor-pointer transition-colors ${
        size === 'xs' ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[10px]'
      }`}
    >
      <Trash2 className="h-3 w-3" />
      <span>{label}</span>
    </button>
  );
}

export function AdminFormField({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A9A9A]">
        {label}
        {required && <span className="text-rose-400 ml-1">*</span>}
      </label>
      {children}
      {hint && <p className="text-[11px] text-[#7A7A7A]">{hint}</p>}
    </div>
  );
}

function getPageWindow(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function PaginationFooter({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (p: number) => void;
  totalItems: number;
  pageSize?: number;
}) {
  if (totalItems === 0) return null;

  const startItem = pageSize ? (currentPage - 1) * pageSize + 1 : null;
  const endItem = pageSize ? Math.min(totalItems, currentPage * pageSize) : null;

  return (
    <div className="shrink-0 pt-3.5 pb-1 border-t border-white/[0.07] flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-[#8A8A8A]">
      <div className="flex items-center gap-2">
        {startItem !== null && endItem !== null ? (
          <span>
            Showing <strong className="text-white font-mono">{startItem}</strong>–
            <strong className="text-white font-mono">{endItem}</strong> of{' '}
            <strong className="text-white font-mono">{totalItems}</strong>
          </span>
        ) : (
          <span>
            Total: <strong className="text-white font-mono">{totalItems}</strong> items
          </span>
        )}
        <span className="text-white/20">•</span>
        <span>
          Page <strong className="text-white font-mono">{currentPage}</strong> of{' '}
          <strong className="text-white font-mono">{totalPages}</strong>
        </span>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => onPageChange(currentPage - 1)}
            aria-label="Previous page"
            className="w-8 h-8 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/[0.07] disabled:opacity-30 flex items-center justify-center text-[#A0A0A0] hover:text-white cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          {getPageWindow(currentPage, totalPages).map((item, idx) =>
            item === 'ellipsis' ? (
              <span key={`e-${idx}`} className="px-1.5 text-[#7A7A7A] select-none font-mono">
                ...
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                className={`min-w-8 h-8 px-2 rounded-lg text-[11px] font-bold font-mono cursor-pointer transition-all ${
                  currentPage === item
                    ? 'bg-brand-accent text-white shadow-[0_4px_12px_rgba(185,120,79,0.28)]'
                    : 'bg-white/[0.03] hover:bg-white/10 text-[#9A9A9A] hover:text-white border border-white/[0.06]'
                }`}
              >
                {item}
              </button>
            )
          )}

          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            aria-label="Next page"
            className="w-8 h-8 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/[0.07] disabled:opacity-30 flex items-center justify-center text-[#A0A0A0] hover:text-white cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export function ModalWrapper({
  title,
  subtitle,
  eyebrow,
  size = 'md',
  children,
  onClose,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  size?: 'md' | 'lg';
  children: React.ReactNode;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const widthClass = size === 'lg' ? 'max-w-lg' : 'max-w-md';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/78 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
    >
      <div
        className={`bg-[#181818] border border-white/[0.1] rounded-2xl w-full ${widthClass} shadow-[0_24px_70px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col max-h-[88vh]`}
      >
        <div className="px-6 py-4 bg-[#131313] border-b border-white/[0.07] flex justify-between items-start gap-4 shrink-0">
          <div className="space-y-0.5 min-w-0">
            {eyebrow && (
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-accent block">
                {eyebrow}
              </span>
            )}
            <h3 className="font-heading text-lg sm:text-xl text-white leading-snug">{title}</h3>
            {subtitle && <p className="text-[11px] text-[#8A8A8A]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-xl bg-white/[0.04] hover:bg-white/10 text-[#8A8A8A] hover:text-white cursor-pointer transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
