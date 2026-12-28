import { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Sparkles, AlertCircle, Database } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { isSupabaseConfigured } from '@/services/supabaseClient';
import { authSignInSchema, authSignUpSchema } from '@/schemas';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { Starfield } from '@/components/brand/Starfield';
import { Button } from '@/components/ui/Button';

export function AuthPage() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { signIn, signUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const nextPath = (location.state as { from?: string } | null)?.from || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const parsed = authSignUpSchema.safeParse({ fullName, email, password });
        if (!parsed.success) {
          setError(parsed.error.issues[0].message);
          return;
        }
        await signUp(parsed.data.fullName, parsed.data.email, parsed.data.password);
        toast('Welcome to Digital Time Capsule', {
          description: 'Your personal space is ready.',
          kind: 'success',
        });
      } else {
        const parsed = authSignInSchema.safeParse({ email, password });
        if (!parsed.success) {
          setError(parsed.error.issues[0].message);
          return;
        }
        await signIn(parsed.data.email, parsed.data.password);
        toast('Welcome back', { kind: 'success' });
      }
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen surface-midnight text-[#F5F0E6]">
      <SandboxBanner />
      <SiteHeader tone="dark" />

      <main className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-4 py-14">
        <Starfield count={38} />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 w-full max-w-md rounded-[2rem] border border-[#C9A66B]/25 bg-[#171E2D]/88 p-7 shadow-2xl backdrop-blur-xl sm:p-9"
        >
          <div className="mb-6 text-center">
            <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#C9A66B]/40 bg-[#C9A66B]/12 text-[#C9A66B]">
              <Sparkles className="h-5 w-5" />
            </span>
            <h1 className="font-serif-display text-3xl font-normal">
              {mode === 'signup' ? 'Begin your capsule' : 'Welcome back'}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#F5F0E6]/65">
              {mode === 'signup'
                ? 'Only capsule creators need an account. Friends contribute with just a link.'
                : 'Sign in to check your countdown, invitations, and unlocked memories.'}
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-[#C9A66B]/25 bg-[#C9A66B]/8 p-3.5 text-xs text-[#E8CFA1]/90">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A66B]" />
              <span>
                Running in Local Sandbox Mode. Accounts are stored locally in this browser until Supabase credentials are added to <code className="rounded bg-white/10 px-1">.env</code>.
              </span>
            </div>
          )}

          <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-full bg-[#101522]/75 p-1">
            {(['signup', 'signin'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setMode(tab);
                  setError(null);
                }}
                className={`rounded-full py-2 text-xs font-medium transition ${
                  mode === tab
                    ? 'bg-[#C9A66B] text-[#101522]'
                    : 'text-[#F5F0E6]/70 hover:text-[#F5F0E6]'
                }`}
              >
                {tab === 'signup' ? 'Create Account' : 'Sign In'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-[#F5F0E6]/65">
                  Your Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  autoComplete="name"
                  className="w-full rounded-xl border border-[#F5F0E6]/15 bg-[#101522]/80 px-4 py-3 text-sm text-[#F5F0E6] placeholder:text-[#F5F0E6]/30 focus:border-[#C9A66B] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-[#F5F0E6]/65">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full rounded-xl border border-[#F5F0E6]/15 bg-[#101522]/80 px-4 py-3 text-sm text-[#F5F0E6] placeholder:text-[#F5F0E6]/30 focus:border-[#C9A66B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-[#F5F0E6]/65">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                className="w-full rounded-xl border border-[#F5F0E6]/15 bg-[#101522]/80 px-4 py-3 text-sm text-[#F5F0E6] placeholder:text-[#F5F0E6]/30 focus:border-[#C9A66B] focus:outline-none"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-400/35 bg-red-500/12 px-3.5 py-2.5 text-xs text-red-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" variant="gold" size="lg" className="w-full" disabled={submitting}>
              {submitting
                ? 'Please wait...'
                : mode === 'signup'
                ? 'Create My Account'
                : 'Sign In'}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-[#F5F0E6]/50">
            Received an invitation link?{' '}
            <Link to="/how-it-works" className="text-[#C9A66B] underline underline-offset-4">
              You don’t need an account to contribute.
            </Link>
          </p>
        </motion.div>
      </main>
    </div>
  );
}
