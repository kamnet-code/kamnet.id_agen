import React from 'react';
import { X } from 'lucide-react';
import type { Tone } from '../types';
import { statusLabel, statusTone } from '../utils/formatters';

export function toneClasses(tone: Tone): { text: string; bg: string; dot: string } {
  switch (tone) {
    case 'primary':
    case 'success':
      return {
        text: 'text-[#047857] dark:text-[#34D399]',
        bg: 'bg-[#047857]/10 dark:bg-[#34D399]/15',
        dot: 'bg-[#047857] dark:bg-[#34D399]',
      };
    case 'warning':
      return {
        text: 'text-[#AB4F09] dark:text-[#FBBF24]',
        bg: 'bg-[#AB4F09]/10 dark:bg-[#FBBF24]/15',
        dot: 'bg-[#AB4F09] dark:bg-[#FBBF24]',
      };
    case 'danger':
      return {
        text: 'text-[#B91C1C] dark:text-[#F87171]',
        bg: 'bg-[#B91C1C]/10 dark:bg-[#F87171]/15',
        dot: 'bg-[#B91C1C] dark:bg-[#F87171]',
      };
    case 'accent':
      return {
        text: 'text-[#9A6700] dark:text-[#F2B01E]',
        bg: 'bg-[#9A6700]/10 dark:bg-[#F2B01E]/15',
        dot: 'bg-[#9A6700] dark:bg-[#F2B01E]',
      };
    case 'violet':
      return {
        text: 'text-[#7E22CE] dark:text-[#C084FC]',
        bg: 'bg-[#7E22CE]/10 dark:bg-[#C084FC]/15',
        dot: 'bg-[#7E22CE] dark:bg-[#C084FC]',
      };
    default:
      return {
        text: 'text-[#5B6678] dark:text-[#9AA6BA]',
        bg: 'bg-[#5B6678]/10 dark:bg-[#9AA6BA]/15',
        dot: 'bg-[#5B6678] dark:bg-[#9AA6BA]',
      };
  }
}

export const StatusPill: React.FC<{ label?: string; status?: string; tone?: Tone }> = ({
  label,
  status,
  tone,
}) => {
  const resolvedTone = tone ?? (status ? statusTone(status) : 'neutral');
  const resolvedLabel = label ?? (status ? statusLabel(status) : '-');
  const cls = toneClasses(resolvedTone);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold whitespace-nowrap ${cls.bg} ${cls.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cls.dot}`} />
      {resolvedLabel}
    </span>
  );
};

export const SectionHeader: React.FC<{
  title: string;
  action?: string;
  onAction?: () => void;
}> = ({ title, action, onAction }) => (
  <div className="mb-2 flex items-center justify-between gap-2">
    <h2 className="text-[14.5px] font-bold tracking-[-0.01em] text-[var(--text)]">{title}</h2>
    {action && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="text-[12.5px] font-bold text-[var(--primary)] hover:underline cursor-pointer"
      >
        {action}
      </button>
    )}
  </div>
);

export const UnderlineTabs: React.FC<{
  options: Array<{ value: string; label: string }>;
  selected: string;
  onSelected: (v: string) => void;
  className?: string;
}> = ({ options, selected, onSelected, className = '' }) => (
  <div
    className={`flex items-center gap-1 overflow-x-auto border-b border-[var(--border)] ${className}`}
  >
    {options.map((opt) => {
      const active = opt.value === selected;
      return (
        <button
          key={opt.value}
          type="button"
          onClick={() => onSelected(opt.value)}
          className={`relative shrink-0 px-3 py-2.5 text-[13px] transition-colors cursor-pointer ${
            active
              ? 'font-bold text-[var(--primary)]'
              : 'font-medium text-[var(--text-muted)] hover:text-[var(--text)]'
          }`}
        >
          {opt.label}
          {active && (
            <span className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-full bg-[var(--primary)]" />
          )}
        </button>
      );
    })}
  </div>
);

export const EntityTile: React.FC<{
  icon: React.ReactNode;
  tone?: Tone;
  title: string;
  subtitle?: string | null;
  meta?: string | null;
  trailing?: React.ReactNode;
  onClick?: () => void;
}> = ({ icon, tone = 'primary', title, subtitle, meta, trailing, onClick }) => {
  const cls = toneClasses(tone);
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left flex items-center gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 transition-colors ${
        onClick ? 'cursor-pointer hover:border-[var(--border-strong)] active:scale-[0.995]' : ''
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] ${cls.bg} ${cls.text}`}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13.5px] font-bold text-[var(--text)]">{title}</div>
        {subtitle && (
          <div className="mt-0.5 truncate text-[12px] text-[var(--text-muted)]">{subtitle}</div>
        )}
        {meta && (
          <div className="mt-0.5 truncate text-[11.5px] text-[var(--text-muted)] opacity-85">
            {meta}
          </div>
        )}
      </div>
      {trailing && <div className="shrink-0">{trailing}</div>}
    </Tag>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ open, onClose, title, subtitle, children, maxWidthClass = 'max-w-lg' }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[90vh] flex flex-col rounded-t-[16px] sm:rounded-[12px] border border-[var(--border)] bg-[var(--surface)] shadow-xl animate-fade-slide`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3.5">
          <div>
            <h3 className="text-[15px] font-extrabold text-[var(--text)]">{title}</h3>
            {subtitle && (
              <p className="mt-0.5 text-[12.5px] text-[var(--text-muted)]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-[8px] p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}> = ({
  open,
  title,
  message,
  confirmLabel = 'Ya',
  destructive = false,
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xl animate-fade-slide"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-[15px] font-bold text-[var(--text)]">{title}</h3>
        <p className="mt-2 text-[13px] leading-relaxed text-[var(--text-muted)]">{message}</p>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-[8px] border border-[var(--border-strong)] px-3.5 py-2 text-[12.5px] font-semibold text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-[8px] px-3.5 py-2 text-[12.5px] font-semibold text-white cursor-pointer ${
              destructive
                ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                : 'bg-[#047857] hover:bg-[#065F46]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  hint?: string;
  action?: React.ReactNode;
}> = ({ icon, title, hint, action }) => (
  <div className="flex flex-col items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-6 py-10 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)]">
      {icon}
    </div>
    <p className="text-[14px] font-bold text-[var(--text)]">{title}</p>
    {hint && <p className="mt-1 max-w-xs text-[12.5px] text-[var(--text-muted)]">{hint}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
