import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

const TAPE_COLORS = {
  coral: 'bg-[#E07A5F]/55',
  gold: 'bg-[#F2CC8F]/78',
  sage: 'bg-[#7BB198]/58',
  sky: 'bg-[#7DA3C6]/55',
  blush: 'bg-[#EBA5AC]/62',
  plum: 'bg-[#B185B0]/55',
};

/**
 * Translucent torn-edge paper washi tape strip for polaroids & memory cards.
 */
export function WashiTape({
  color = 'gold',
  className,
}: {
  color?: keyof typeof TAPE_COLORS;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'washi-tape pointer-events-none block h-5 w-24 rounded-[2px]',
        TAPE_COLORS[color],
        className
      )}
    />
  );
}

const STICKER_STYLES = {
  coral: 'bg-[#E07A5F] text-white',
  gold: 'bg-[#F2CC8F] text-[#2A211B]',
  sage: 'bg-[#5E937B] text-white',
  sky: 'bg-[#5C82A6] text-white',
  blush: 'bg-[#D97585] text-white',
  plum: 'bg-[#7D4E7B] text-white',
  midnight: 'bg-[#121A30] text-[#F2CC8F]',
};

/**
 * Die-cut vinyl scrapbook sticker with crisp white border & soft shadow.
 */
export function StickerBadge({
  children,
  tone = 'coral',
  rotate = '-rotate-3',
  className,
}: {
  children: ReactNode;
  tone?: keyof typeof STICKER_STYLES;
  rotate?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'sticker-shadow inline-flex items-center gap-1 rounded-full border-[2.5px] border-[#FFFCF6] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] select-none',
        STICKER_STYLES[tone],
        rotate,
        className
      )}
    >
      {children}
    </span>
  );
}

/**
 * Authentic perforated-edge vintage airmail postage stamp for 2027 delivery.
 */
export function PostageStamp({
  label = 'TO 2027',
  sublabel = 'NO PEEKING',
  className,
}: {
  label?: string;
  sublabel?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'sticker-shadow inline-flex flex-col items-center justify-center rounded-sm border-[3px] border-dashed border-[#E07A5F]/75 bg-[#FFFCF6] px-3 py-2 text-center text-[#2A211B] rotate-6 select-none',
        className
      )}
    >
      <span className="text-[8px] font-bold uppercase tracking-[0.22em] text-[#E07A5F]">
        AIRMAIL · IST
      </span>
      <span className="mt-0.5 font-serif-display text-sm font-semibold leading-none text-[#121A30]">
        {label}
      </span>
      <span className="mt-1 border-t border-[#E07A5F]/40 pt-0.5 text-[7.5px] font-semibold uppercase tracking-[0.18em] text-[#7D6249]">
        {sublabel}
      </span>
    </div>
  );
}

/**
 * Playful comic/storyline wax seal stamp for locked capsules.
 */
export function WaxSealStamp({
  text = 'SEALED',
  subtext = 'DO NOT OPEN',
  className,
}: {
  text?: string;
  subtext?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-[#F6D88E]/70 bg-[radial-gradient(circle_at_35%_30%,#E9896F_0%,#C95B42_55%,#8E3827_100%)] text-center text-[#FFF6E5] shadow-[0_8px_20px_rgba(142,56,39,0.45)] -rotate-12 select-none',
        className
      )}
    >
      <span className="text-[9px] font-bold tracking-[0.18em]">{text}</span>
      <span className="mt-0.5 text-[6.5px] uppercase tracking-[0.12em] opacity-85">{subtext}</span>
    </div>
  );
}

/**
 * Hand-drawn playful SVG doodles to bring scrapbook warmth to corners & headers.
 */
export function DoodleSparkle({
  color = '#E07A5F',
  className = 'h-7 w-7',
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <path
        d="M20 3 C21.5 14 26 18.5 37 20 C26 21.5 21.5 26 20 37 C18.5 26 14 21.5 3 20 C14 18.5 18.5 14 20 3 Z"
        fill={color}
      />
    </svg>
  );
}

export function DoodleHeart({
  color = '#D97585',
  className = 'h-6 w-6',
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 36 32" className={className} fill="none" aria-hidden="true">
      <path
        d="M18 29 C14 24 3 17 3 9.5 C3 5 6.8 2 11 2 C14.1 2 16.5 3.8 18 6.4 C19.5 3.8 21.9 2 25 2 C29.2 2 33 5 33 9.5 C33 17 22 24 18 29 Z"
        fill={color}
        stroke="#FFFCF6"
        strokeWidth="2.4"
      />
    </svg>
  );
}

export function DoodleLoopArrow({
  color = '#E07A5F',
  className = 'h-10 w-16',
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 80 44" className={className} fill="none" aria-hidden="true">
      <path
        d="M4 34 C18 32 30 22 28 12 C26 4 14 8 18 18 C22 28 48 28 70 14"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="4 3"
      />
      <path
        d="M61 11 L72 13 L68 23"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Playful floating celebratory stickers/sparkles for the submission confirmation screen.
 */
export function ConfettiBurst() {
  const pieces = [
    { x: -155, y: -40, color: '#E07A5F', size: 12, rot: -25, shape: 'circle' },
    { x: -115, y: -88, color: '#F2CC8F', size: 14, rot: 18, shape: 'rect' },
    { x: -65, y: -62, color: '#5E937B', size: 10, rot: -12, shape: 'circle' },
    { x: 68, y: -74, color: '#D97585', size: 13, rot: 28, shape: 'rect' },
    { x: 120, y: -42, color: '#5C82A6', size: 11, rot: -20, shape: 'circle' },
    { x: 162, y: -80, color: '#7D4E7B', size: 14, rot: 35, shape: 'rect' },
    { x: -138, y: 22, color: '#F2CC8F', size: 10, rot: 45, shape: 'rect' },
    { x: 142, y: 18, color: '#E07A5F', size: 11, rot: -32, shape: 'circle' },
  ];

  return (
    <div className="pointer-events-none absolute inset-x-0 top-10 flex justify-center" aria-hidden="true">
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, x: 0, y: 12, scale: 0.2, rotate: 0 }}
          animate={{ opacity: [0, 1, 0.9, 0.55], x: p.x, y: p.y, scale: [0.3, 1.15, 1], rotate: p.rot }}
          transition={{ duration: 1.0, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            'absolute',
            p.shape === 'circle' ? 'rounded-full' : 'rounded-[3px]'
          )}
          style={{
            backgroundColor: p.color,
            width: p.size,
            height: p.shape === 'circle' ? p.size : p.size * 0.6,
          }}
        />
      ))}
    </div>
  );
}
