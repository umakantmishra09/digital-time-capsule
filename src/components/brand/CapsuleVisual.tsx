import { motion } from 'motion/react';
import { THEME_PRESET_MAP } from '@/lib/constants';
import type { ThemePresetId } from '@/types';
import { cn } from '@/lib/utils';

/**
 * Editorial heirloom capsule cover — uses custom uploaded photo when provided,
 * otherwise renders a warm atmospheric layered gradient matching the preset theme.
 */
export function CapsuleCover({
  themePreset,
  coverUrl,
  title,
  className,
  showEmblem = true,
}: {
  themePreset: ThemePresetId;
  coverUrl?: string;
  title?: string;
  className?: string;
  showEmblem?: boolean;
}) {
  const preset = THEME_PRESET_MAP[themePreset] ?? THEME_PRESET_MAP.midnight_gold;
  const isLight = themePreset === 'warm_ivory' && !coverUrl;

  return (
    <div
      className={cn('relative overflow-hidden rounded-2xl', className)}
      style={{ background: preset.gradient }}
    >
      {coverUrl && (
        <img
          src={coverUrl}
          alt={title || 'Capsule cover'}
          className="h-full w-full object-cover transition-transform duration-700 ease-out"
        />
      )}
      <div
        className={cn(
          'pointer-events-none absolute inset-0',
          coverUrl
            ? 'bg-gradient-to-t from-[#101522]/78 via-[#101522]/18 to-transparent'
            : ''
        )}
      />
      {showEmblem && !coverUrl && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-55">
          <svg viewBox="0 0 180 180" className="h-32 w-32" fill="none">
            <circle
              cx="90"
              cy="90"
              r="58"
              stroke={isLight ? '#806B52' : '#C9A66B'}
              strokeOpacity="0.45"
              strokeWidth="0.9"
              strokeDasharray="3 5"
            />
            <circle
              cx="90"
              cy="90"
              r="42"
              stroke={isLight ? '#806B52' : '#C9A66B'}
              strokeOpacity="0.65"
              strokeWidth="1"
            />
            <path
              d="M90 36 L94 86 L144 90 L94 94 L90 144 L86 94 L36 90 L86 86 Z"
              fill={isLight ? '#806B52' : '#C9A66B'}
              fillOpacity="0.24"
            />
            <circle
              cx="90"
              cy="90"
              r="5"
              fill={isLight ? '#806B52' : '#C9A66B'}
            />
          </svg>
        </div>
      )}
    </div>
  );
}

/**
 * Interactive centerpiece heirloom capsule illustration for waiting room & reveal sequence.
 */
export function CapsuleCenterpiece({
  state = 'sealed',
  size = 'md',
}: {
  state?: 'sealed' | 'glowing' | 'opening' | 'opened';
  size?: 'sm' | 'md' | 'lg';
}) {
  const dim =
    size === 'sm' ? 'h-32 w-32' : size === 'lg' ? 'h-64 w-64 sm:h-72 sm:w-72' : 'h-48 w-48 sm:h-56 sm:w-56';

  return (
    <div className={cn('relative flex items-center justify-center', dim)}>
      {/* Ambient golden aura */}
      <motion.div
        animate={{
          scale: state === 'opening' || state === 'opened' ? [1, 1.8, 2.2] : [0.95, 1.08, 0.95],
          opacity: state === 'opening' ? [0.4, 0.95, 0.7] : state === 'opened' ? 0.55 : [0.28, 0.52, 0.28],
        }}
        transition={{
          duration: state === 'opening' ? 2.2 : 5,
          repeat: state === 'opening' || state === 'opened' ? 0 : Infinity,
          ease: 'easeInOut',
        }}
        className="absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(201,166,107,0.48)_0%,rgba(201,166,107,0.12)_45%,transparent_72%)] blur-2xl"
      />

      {/* Celestial orbit rings */}
      <svg
        viewBox="0 0 240 240"
        className="animate-spin-slow absolute inset-0 h-full w-full opacity-55"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="120" cy="120" r="108" stroke="#C9A66B" strokeOpacity="0.24" strokeDasharray="2 7" />
        <circle cx="120" cy="120" r="88" stroke="#C9A66B" strokeOpacity="0.18" />
        <circle cx="120" cy="12" r="2.8" fill="#C9A66B" />
        <circle cx="208" cy="120" r="2" fill="#F5E7C8" fillOpacity="0.7" />
      </svg>

      {/* Main brass & glass vessel */}
      <motion.div
        animate={
          state === 'opening'
            ? { y: [0, -10, 0], scale: [1, 1.06, 1.12] }
            : state === 'opened'
            ? { scale: 1.05 }
            : { y: [0, -6, 0] }
        }
        transition={{
          duration: state === 'opening' ? 1.8 : 6,
          repeat: state === 'opening' || state === 'opened' ? 0 : Infinity,
          ease: 'easeInOut',
        }}
        className="relative flex h-[66%] w-[46%] flex-col items-center justify-center"
      >
        {/* Top lid */}
        <motion.div
          animate={
            state === 'opening' || state === 'opened'
              ? { y: -26, rotate: -14, opacity: 0.9 }
              : { y: 0, rotate: 0 }
          }
          transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-20 h-[24%] w-full rounded-t-[999px] border border-[#C9A66B]/65 bg-gradient-to-b from-[#DFC38E] via-[#B48F52] to-[#745930] shadow-lg"
        >
          <div className="mx-auto mt-1.5 h-1.5 w-8 rounded-full bg-[#F5E7C8]/50" />
        </motion.div>

        {/* Glass core containing warm memories light */}
        <div className="relative z-10 flex h-[54%] w-[90%] items-center justify-center overflow-hidden border-x border-[#C9A66B]/55 bg-gradient-to-b from-[#171E2D]/85 via-[#28241F]/80 to-[#171E2D]/90 backdrop-blur-md">
          <motion.div
            animate={{
              opacity:
                state === 'opening' || state === 'opened'
                  ? 1
                  : state === 'glowing'
                  ? [0.65, 1, 0.65]
                  : [0.35, 0.65, 0.35],
              scale: state === 'opening' ? 1.8 : 1,
            }}
            transition={{ duration: state === 'opening' ? 1.4 : 3.6, repeat: state === 'opening' ? 0 : Infinity }}
            className="h-14 w-14 rounded-full bg-[radial-gradient(circle,#FFF4D6_0%,#C9A66B_42%,transparent_75%)]"
          />
          <div className="absolute inset-y-0 left-2 w-1.5 bg-gradient-to-b from-white/20 via-white/5 to-transparent" />
        </div>

        {/* Bottom base */}
        <div className="relative z-20 h-[22%] w-full rounded-b-[999px] border border-[#C9A66B]/65 bg-gradient-to-t from-[#5C4626] via-[#9D7B44] to-[#C9A66B] shadow-xl">
          <div className="mx-auto mt-1.5 h-1 w-10 rounded-full bg-[#101522]/40" />
        </div>
      </motion.div>
    </div>
  );
}
