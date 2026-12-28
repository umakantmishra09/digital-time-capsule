import { useMemo } from 'react';

interface Star {
  id: number;
  left: string;
  top: string;
  size: number;
  delay: string;
  duration: string;
  opacity: number;
}

export function Starfield({ count = 48, className = '' }: { count?: number; className?: string }) {
  const stars = useMemo<Star[]>(() => {
    // Deterministic pseudo-random distribution so stars never jump across renders
    let seed = 4219;
    const next = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: `${(next() * 100).toFixed(2)}%`,
      top: `${(next() * 100).toFixed(2)}%`,
      size: next() > 0.78 ? 2.6 : next() > 0.4 ? 1.8 : 1.2,
      delay: `${(next() * 5).toFixed(2)}s`,
      duration: `${(3.2 + next() * 4.5).toFixed(2)}s`,
      opacity: 0.25 + next() * 0.65,
    }));
  }, [count]);

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {stars.map((s) => (
        <span
          key={s.id}
          className="animate-twinkle absolute rounded-full bg-[#F5E7C8]"
          style={{
            left: s.left,
            top: s.top,
            width: `${s.size}px`,
            height: `${s.size}px`,
            opacity: s.opacity,
            ['--twinkle-delay' as string]: s.delay,
            ['--twinkle-duration' as string]: s.duration,
          }}
        />
      ))}
    </div>
  );
}
