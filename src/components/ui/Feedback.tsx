import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-2xl bg-[#C9A66B]/12', className)}
      aria-hidden="true"
    />
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  tone = 'light',
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  tone?: 'light' | 'dark';
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-dashed px-6 py-14 text-center',
        tone === 'light'
          ? 'border-[#806B52]/25 bg-[#F5F0E6]/60 text-[#2A231B]'
          : 'border-[#C9A66B]/25 bg-[#171E2D]/50 text-[#F5F0E6]'
      )}
    >
      <div
        className={cn(
          'mb-4 flex h-14 w-14 items-center justify-center rounded-full',
          tone === 'light'
            ? 'bg-[#E9DFCD] text-[#806B52]'
            : 'bg-[#C9A66B]/12 text-[#C9A66B]'
        )}
      >
        {icon}
      </div>
      <h3 className="font-serif-display text-xl font-medium">{title}</h3>
      <p
        className={cn(
          'mt-2 max-w-md text-sm leading-relaxed',
          tone === 'light' ? 'text-[#5C4F40]' : 'text-[#F5F0E6]/70'
        )}
      >
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
