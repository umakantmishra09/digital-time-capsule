import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { CapsuleStatus } from '@/types';
import { Lock, Sparkles, Feather } from 'lucide-react';

export function StatusBadge({
  status,
  tone = 'dark',
}: {
  status: CapsuleStatus;
  tone?: 'dark' | 'light';
}) {
  if (status === 'collecting') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em]',
          tone === 'dark'
            ? 'border-[#C9A66B]/35 bg-[#C9A66B]/12 text-[#E8CFA1]'
            : 'border-[#806B52]/30 bg-[#E9DFCD]/80 text-[#5C462F]'
        )}
      >
        <Feather className="h-3 w-3" />
        Collecting Memories
      </span>
    );
  }
  if (status === 'sealed') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em]',
          tone === 'dark'
            ? 'border-[#F5F0E6]/25 bg-[#F5F0E6]/10 text-[#F5F0E6]/90'
            : 'border-[#101522]/20 bg-[#101522]/10 text-[#101522]'
        )}
      >
        <Lock className="h-3 w-3" />
        Sealed & Waiting
      </span>
    );
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em]',
        tone === 'dark'
          ? 'border-[#C9A66B]/60 bg-[#C9A66B]/22 text-[#F5E1BA]'
          : 'border-[#C9A66B]/50 bg-[#C9A66B]/20 text-[#5A421D]'
      )}
    >
      <Sparkles className="h-3 w-3" />
      Unlocked
    </span>
  );
}

export function Eyebrow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        'text-[11px] font-medium uppercase tracking-[0.22em] text-[#C9A66B]',
        className
      )}
    >
      {children}
    </p>
  );
}
