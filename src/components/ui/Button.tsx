import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A66B]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:pointer-events-none disabled:opacity-45 active:scale-[0.985]',
  {
    variants: {
      variant: {
        gold: 'bg-gradient-to-r from-[#E4B254] via-[#F2CC8F] to-[#E69D73] text-[#121A30] font-semibold shadow-[0_10px_28px_-10px_rgba(224,122,95,0.55)] hover:brightness-105 hover:shadow-[0_14px_34px_-10px_rgba(224,122,95,0.75)]',
        midnight: 'bg-[#101522] text-[#F5F0E6] shadow-[0_10px_28px_-12px_rgba(16,21,34,0.6)] hover:bg-[#1B2438]',
        ivory: 'bg-[#F5F0E6] text-[#101522] shadow-[0_10px_30px_-12px_rgba(0,0,0,0.4)] hover:bg-white',
        outlineGold: 'border border-[#C9A66B]/45 bg-[#C9A66B]/5 text-[#F5F0E6] hover:border-[#C9A66B] hover:bg-[#C9A66B]/14',
        outlineDark: 'border border-[#806B52]/30 bg-transparent text-[#2A231B] hover:border-[#806B52]/65 hover:bg-[#E9DFCD]/55',
        outlineLight: 'border border-[#F5F0E6]/22 bg-white/5 text-[#F5F0E6] backdrop-blur-sm hover:border-[#F5F0E6]/45 hover:bg-white/10',
        ghost: 'bg-transparent text-current hover:bg-white/8',
        ghostDark: 'bg-transparent text-[#5C4F40] hover:bg-[#806B52]/10 hover:text-[#2A231B]',
        danger: 'border border-red-400/35 bg-red-500/12 text-red-700 hover:bg-red-500/20',
        dangerDark: 'border border-red-400/35 bg-red-500/15 text-red-200 hover:bg-red-500/25',
      },
      size: {
        sm: 'h-9 px-4 text-xs tracking-wide',
        md: 'h-11 px-6 text-sm',
        lg: 'h-13 px-8 text-sm tracking-wide',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'gold',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);

Button.displayName = 'Button';
