import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, AlertCircle } from 'lucide-react';
import { capsuleService } from '@/services/capsuleService';
import { contributorIdentitySchema } from '@/schemas';
import { useToast } from '@/context/ToastContext';
import type { DisplayIdentityMode, PublicCapsuleSummary } from '@/types';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { Button } from '@/components/ui/Button';
import { Eyebrow } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Feedback';

export function ContributorJoinPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [capsule, setCapsule] = useState<PublicCapsuleSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [realName, setRealName] = useState('');
  const [displayMode, setDisplayMode] = useState<DisplayIdentityMode>('real');
  const [email, setEmail] = useState('');
  const [relationshipNote, setRelationshipNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!slug) return;
    capsuleService
      .getPublicCapsuleSummary(slug)
      .then((res) => {
        if (!res) navigate('/');
        else setCapsule(res);
      })
      .finally(() => setLoading(false));
  }, [slug, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setError(null);

    const parsed = contributorIdentitySchema.safeParse({
      realName,
      displayMode,
      email: email || undefined,
      relationshipNote: relationshipNote || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }

    setSubmitting(true);
    try {
      const session = await capsuleService.createContributorSession({
        slug,
        ...parsed.data,
      });
      sessionStorage.setItem(`dtc_token_${slug}`, session.continuationToken);
      toast(`Welcome, ${parsed.data.realName}`, {
        description: 'Step into the Memory Creation Studio.',
        kind: 'success',
      });
      navigate(`/continue/${session.continuationToken}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join capsule.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !capsule) {
    return (
      <div className="min-h-screen surface-paper flex items-center justify-center p-6">
        <Skeleton className="h-96 w-full max-w-xl" />
      </div>
    );
  }

  return (
    <div className="min-h-screen surface-paper text-[#2A231B]">
      <SandboxBanner />

      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-12 sm:px-6">
        <Link
          to={`/invite/${capsule.inviteSlug}`}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#806B52] hover:text-[#2A231B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to invitation
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="surface-letter rounded-[2rem] border border-[#806B52]/18 p-7 sm:p-10"
        >
          <Eyebrow className="text-[#806B52]">For {capsule.title}</Eyebrow>
          <h1 className="mt-2 font-serif-display text-3xl font-normal">
            Before you begin, who are you?
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#5C4F40]">
            No account needed. Tell us your real name — and decide how your name should appear when the capsule opens.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#806B52]">
                Your Real Name
              </label>
              <input
                value={realName}
                onChange={(e) => setRealName(e.target.value)}
                placeholder="e.g., Meera Iyer"
                className="w-full rounded-xl border border-[#806B52]/25 bg-[#F5F0E6]/65 px-4 py-3 text-sm text-[#2A231B] focus:border-[#C9A66B] focus:bg-white focus:outline-none"
              />
              <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[#806B52]">
                <Lock className="h-3 w-3" />
                Stored privately regardless of your public display choice below.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-[#806B52]">
                How should your memories be signed?
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  {
                    id: 'real' as const,
                    icon: Eye,
                    title: 'My actual name',
                    desc: `Shown as “${realName.trim() || 'Your Name'}”`,
                  },
                  {
                    id: 'anonymous' as const,
                    icon: EyeOff,
                    title: 'Anonymous',
                    desc: 'Shown as “Anonymous” at reveal',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDisplayMode(opt.id)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      displayMode === opt.id
                        ? 'border-[#C9A66B] bg-[#101522] text-[#F5F0E6]'
                        : 'border-[#806B52]/20 bg-[#F5F0E6]/60 text-[#2A231B] hover:border-[#C9A66B]/60'
                    }`}
                  >
                    <opt.icon
                      className={`h-4 w-4 ${displayMode === opt.id ? 'text-[#C9A66B]' : 'text-[#806B52]'}`}
                    />
                    <p className="mt-2 text-sm font-medium">{opt.title}</p>
                    <p
                      className={`mt-0.5 text-[11px] ${
                        displayMode === opt.id ? 'text-[#F5F0E6]/70' : 'text-[#806B52]'
                      }`}
                    >
                      {opt.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#806B52]">
                  How you know them <span className="opacity-60">(optional)</span>
                </label>
                <input
                  value={relationshipNote}
                  onChange={(e) => setRelationshipNote(e.target.value)}
                  placeholder="e.g., College roommate"
                  className="w-full rounded-xl border border-[#806B52]/24 bg-[#F5F0E6]/65 px-4 py-2.5 text-sm focus:border-[#C9A66B] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#806B52]">
                  Email for reveal alert <span className="opacity-60">(optional)</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#806B52]/24 bg-[#F5F0E6]/65 px-4 py-2.5 text-sm focus:border-[#C9A66B] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" variant="midnight" size="lg" className="w-full" disabled={submitting}>
              {submitting ? 'Opening studio...' : 'Enter the Memory Studio'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </motion.div>
      </main>
    </div>
  );
}
