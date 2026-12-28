import { useEffect, useState } from 'react';
import { getCountdownParts, cn } from '@/lib/utils';

export function CountdownDisplay({
  targetIso,
  label,
  tone = 'dark',
  compact = false,
  onComplete,
}: {
  targetIso: string;
  label?: string;
  tone?: 'dark' | 'light';
  compact?: boolean;
  onComplete?: () => void;
}) {
  const [parts, setParts] = useState(() => getCountdownParts(targetIso));

  useEffect(() => {
    let fired = false;
    const tick = () => {
      const next = getCountdownParts(targetIso);
      setParts(next);
      if (next.isPast && !fired && onComplete) {
        fired = true;
        onComplete();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [targetIso, onComplete]);

  const units = [
    { label: 'Days', value: String(parts.days).padStart(2, '0') },
    { label: 'Hours', value: String(parts.hours).padStart(2, '0') },
    { label: 'Minutes', value: String(parts.minutes).padStart(2, '0') },
    { label: 'Seconds', value: String(parts.seconds).padStart(2, '0') },
  ];

  return (
    <div className="flex flex-col items-center">
      {label && (
        <p
          className={cn(
            'mb-3 text-[11px] font-medium uppercase tracking-[0.2em]',
            tone === 'dark' ? 'text-[#C9A66B]' : 'text-[#806B52]'
          )}
        >
          {label}
        </p>
      )}
      <div className={cn('flex items-center', compact ? 'gap-2 sm:gap-3' : 'gap-3 sm:gap-5')}>
        {units.map((u, idx) => (
          <div key={u.label} className="flex items-center gap-2 sm:gap-4">
            <div
              className={cn(
                'flex flex-col items-center justify-center rounded-2xl border backdrop-blur-sm',
                compact
                  ? 'min-w-[54px] px-2.5 py-2'
                  : 'min-w-[68px] px-3.5 py-3.5 sm:min-w-[92px] sm:px-5 sm:py-5',
                tone === 'dark'
                  ? 'border-[#C9A66B]/22 bg-[#171E2D]/65 text-[#F5F0E6]'
                  : 'border-[#806B52]/20 bg-[#FCF9F2]/90 text-[#2A231B]'
              )}
            >
              <span
                className={cn(
                  'font-serif-display tabular-nums leading-none tracking-tight',
                  compact ? 'text-xl sm:text-2xl' : 'text-3xl sm:text-5xl'
                )}
              >
                {u.value}
              </span>
              <span
                className={cn(
                  'mt-1.5 uppercase tracking-[0.16em]',
                  compact ? 'text-[9px]' : 'text-[10px]',
                  tone === 'dark' ? 'text-[#F5F0E6]/55' : 'text-[#5C4F40]/75'
                )}
              >
                {u.label}
              </span>
            </div>
            {idx < units.length - 1 && !compact && (
              <span className="hidden font-serif-display text-2xl text-[#C9A66B]/45 sm:inline">
                ·
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
