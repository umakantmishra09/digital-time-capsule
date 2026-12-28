import { useState } from 'react';
import { Database, X } from 'lucide-react';
import { isSupabaseConfigured } from '@/services/supabaseClient';

/**
 * Honest indicator shown ONLY when Supabase env credentials are not yet configured.
 */
export function SandboxBanner() {
  const [dismissed, setDismissed] = useState(false);
  if (isSupabaseConfigured || dismissed) return null;

  return (
    <div className="relative z-40 border-b border-[#C9A66B]/25 bg-[#191F2E] px-4 py-2 text-center text-[11px] text-[#E9DFCD]/85 sm:text-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 pr-6">
        <Database className="h-3.5 w-3.5 shrink-0 text-[#C9A66B]" />
        <span>
          <strong className="font-medium text-[#C9A66B]">Local Sandbox Mode:</strong>{' '}
          Supabase credentials are not set in <code className="rounded bg-white/10 px-1">.env</code>. Data &amp; media are persisted locally in your browser with full privacy rules enforced.
        </span>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Hide sandbox notice"
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-[#E9DFCD]/50 hover:text-[#E9DFCD]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
