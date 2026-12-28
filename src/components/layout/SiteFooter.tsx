import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SiteFooter({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const isDark = tone === 'dark';
  return (
    <footer
      className={cn(
        'border-t py-12',
        isDark
          ? 'border-[#F5F0E6]/10 bg-[#0C101B] text-[#F5F0E6]/70'
          : 'border-[#806B52]/16 bg-[#EAE1D0] text-[#5C4F40]'
      )}
    >
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#C9A66B]" />
            <span
              className={cn(
                'font-serif-display text-lg',
                isDark ? 'text-[#F5F0E6]' : 'text-[#2A231B]'
              )}
            >
              Digital Time Capsule
            </span>
          </div>
          <p className="mt-2 max-w-sm text-xs leading-relaxed opacity-80">
            A place where people leave pieces of themselves for someone to discover later.
            New Year 2027 Edition · IST.
          </p>
        </div>
        <div className="flex flex-wrap gap-6 text-xs">
          <Link to="/how-it-works" className="hover:text-[#C9A66B]">
            How It Works
          </Link>
          <Link to="/create" className="hover:text-[#C9A66B]">
            Create Capsule
          </Link>
          <Link to="/dashboard" className="hover:text-[#C9A66B]">
            Dashboard
          </Link>
          <Link to="/auth" className="hover:text-[#C9A66B]">
            Sign In
          </Link>
        </div>
      </div>
    </footer>
  );
}
