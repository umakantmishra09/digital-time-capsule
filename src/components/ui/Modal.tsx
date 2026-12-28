import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './Button';

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  tone = 'light',
  className,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  tone?: 'light' | 'dark';
  className?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0A0E17]/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'relative z-10 max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl border p-6 shadow-2xl sm:p-8',
              tone === 'light'
                ? 'border-[#806B52]/20 bg-[#FCF9F2] text-[#2A231B]'
                : 'border-[#C9A66B]/25 bg-[#171E2D] text-[#F5F0E6]',
              className
            )}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className={cn(
                'absolute right-5 top-5 rounded-full p-2 transition',
                tone === 'light'
                  ? 'text-[#5C4F40] hover:bg-[#E9DFCD]'
                  : 'text-[#F5F0E6]/60 hover:bg-white/10 hover:text-[#F5F0E6]'
              )}
            >
              <X className="h-4 w-4" />
            </button>
            {title && (
              <h3 className="pr-8 font-serif-display text-2xl font-medium tracking-tight">
                {title}
              </h3>
            )}
            {description && (
              <p
                className={cn(
                  'mt-2 text-sm leading-relaxed',
                  tone === 'light' ? 'text-[#5C4F40]' : 'text-[#F5F0E6]/70'
                )}
              >
                {description}
              </p>
            )}
            <div className={title || description ? 'mt-6' : ''}>{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} tone="light">
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="outlineDark" size="sm" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          variant={destructive ? 'danger' : 'midnight'}
          size="sm"
          onClick={onConfirm}
          disabled={loading}
        >
          {loading ? 'Please wait...' : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
