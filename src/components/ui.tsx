import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { AVATAR_MAP, getAvatarColor } from '../utils/avatars';
import { getInitials } from '../utils/hrmsLogic';
import { useHRMS } from '../context/HRMSContext';

export function PineLogo({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="10" fill="#E54F38" />
      <path
        d="M18 6.5L25.5 16H21.2L26.2 22.5H21.6L25.2 27.5H10.8L14.4 22.5H9.8L14.8 16H10.5L18 6.5Z"
        fill="#FFFFFF"
      />
      <rect x="16.5" y="27" width="3" height="3.5" rx="1" fill="#FFFFFF" />
    </svg>
  );
}

export function Avatar({
  name,
  avatarKey,
  src: srcOverride,
  size = 'md',
}: {
  name: string;
  avatarKey?: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}) {
  const sizes = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-8 w-8 text-xs',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-sm',
    xl: 'h-16 w-16 text-lg',
  };
  const src = srcOverride || (avatarKey ? AVATAR_MAP[avatarKey] : undefined);

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        loading="lazy"
        className={`${sizes[size]} rounded-full object-cover shrink-0 bg-slate-200 dark:bg-slate-700`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizes[size]} ${getAvatarColor(name)} rounded-full flex items-center justify-center font-semibold shrink-0 select-none`}
    >
      {getInitials(name)}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const widthClass = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-4xl',
  }[size];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className={`relative w-full ${widthClass} max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden`}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h2>
                {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="px-6 py-5 overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function StatusText({ status }: { status: string }) {
  const norm = status.toLowerCase();
  let cls = 'text-slate-600 dark:text-slate-400';
  if (['active', 'approved', 'paid', 'on time', 'on track', 'completed', 'done', 'hired', 'settled', 'validated', 'open', 'valid'].includes(norm)) {
    cls = 'text-emerald-700 dark:text-emerald-400';
  } else if (['confirmed'].includes(norm)) {
    cls = 'text-blue-700 dark:text-blue-400';
  } else if (['requested', 'pending', 'late arrival', 'early departure', 'at risk', 'in progress', 'review', 'review ongoing', 'on hold', 'draft', 'maintenance', 'expiring soon', 'batched'].includes(norm)) {
    cls = 'text-amber-700 dark:text-amber-400';
  } else if (['rejected', 'absent', 'overdue', 'behind', 'high', 'inactive', 'closed', 'expired'].includes(norm)) {
    cls = 'text-red-700 dark:text-red-400';
  }
  return <span className={`font-semibold text-xs whitespace-nowrap ${cls}`}>{status}</span>;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 px-4 py-2 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast } = useHRMS();

  return (
    <div className="fixed bottom-4 right-4 z-[70] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon = t.tone === 'error' ? AlertCircle : t.tone === 'info' ? Info : CheckCircle2;
          const color =
            t.tone === 'error'
              ? 'border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300'
              : t.tone === 'info'
                ? 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                : 'border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-300';
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.95 }}
              transition={{ duration: 0.25 }}
              className={`pointer-events-auto flex items-center gap-2.5 rounded-xl bg-white dark:bg-slate-900 border ${color} px-4 py-3 shadow-lg text-sm font-medium`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1 text-slate-800 dark:text-slate-100">{t.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export const sectionVariants = {
  hidden: { opacity: 0, y: 22 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

export const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.04,
    },
  },
};
