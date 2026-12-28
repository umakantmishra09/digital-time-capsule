import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Heart, Lock, Sparkles, Clock } from 'lucide-react';
import { capsuleService } from '@/services/capsuleService';
import { formatIST } from '@/lib/utils';
import type { PublicCapsuleSummary } from '@/types';
import { CapsuleCover } from '@/components/brand/CapsuleVisual';
import { Starfield } from '@/components/brand/Starfield';
import {
  DoodleHeart,
  PostageStamp,
  StickerBadge,
  WashiTape,
} from '@/components/brand/ScrapbookElements';
import { CountdownDisplay } from '@/components/CountdownDisplay';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Feedback';
import { SandboxBanner } from '@/components/layout/SandboxBanner';

export function InviteLandingPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [capsule, setCapsule] = useState<PublicCapsuleSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    capsuleService
      .getPublicCapsuleSummary(slug)
      .then((res) => {
        if (!res) setNotFound(true);
        else setCapsule(res);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen surface-midnight flex items-center justify-center p-6">
        <Skeleton className="h-[520px] w-full max-w-2xl" />
      </div>
    );
  }

  if (notFound || !capsule) {
    return (
      <div className="min-h-screen surface-midnight relative flex flex-col items-center justify-center px-4 text-center text-[#F5F0E6]">
        <Starfield count={36} />
        <div className="relative z-10 max-w-md">
          <Lock className="mx-auto mb-4 h-10 w-10 text-[#C9A66B]" />
          <h1 className="font-serif-display text-3xl">Invitation not found</h1>
          <p className="mt-3 text-sm text-[#F5F0E6]/70">
            This capsule link may have expired, been removed, or been mistyped. Please check the link with the person who invited you.
          </p>
          <Link to="/" className="mt-7 inline-block">
            <Button variant="gold">Return Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  const canContribute =
    (capsule.status === 'collecting' && new Date(capsule.sealAt).getTime() > Date.now()) ||
    (capsule.status === 'unlocked' && capsule.allowPostRevealContributions);

  const savedToken = sessionStorage.getItem(`dtc_token_${capsule.inviteSlug}`);

  return (
    <div className="min-h-screen surface-midnight relative text-[#F5F0E6]">
      <SandboxBanner />
      <Starfield count={48} />

      <main className="relative z-10 mx-auto flex min-h-[calc(100vh-2rem)] max-w-3xl flex-col items-center justify-center px-4 py-12 sm:px-6 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="w-full overflow-hidden rounded-[2.5rem] border border-[#C9A66B]/28 bg-[#171E2D]/82 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.85)] backdrop-blur-xl"
        >
          <div className="relative">
            <WashiTape color="coral" className="absolute -top-2.5 left-12 z-20 -rotate-2" />
            <div className="pointer-events-none absolute right-5 top-5 z-20 hidden sm:block">
              <PostageStamp label="TO 2027" sublabel="TOP SECRET" />
            </div>
            <CapsuleCover
              themePreset={capsule.themePreset}
              coverUrl={capsule.coverUrl}
              title={capsule.title}
              className="aspect-[16/8.5] w-full rounded-none"
            />
            <div className="absolute left-5 top-5 flex flex-wrap items-center gap-2">
              <StatusBadge status={capsule.status} tone="dark" />
              <StickerBadge tone="gold" rotate="-rotate-2">
                No account needed!
              </StickerBadge>
            </div>
          </div>

          <div className="p-7 sm:p-11">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#F2CC8F]">
              A personal invitation from {capsule.ownerName}
            </p>
            <h1 className="mt-2 font-serif-display text-3xl font-normal leading-tight sm:text-5xl">
              {capsule.title}
            </h1>

            <div className="relative mt-6 rounded-2xl border border-[#F2CC8F]/20 bg-[#121A30]/65 p-6">
              <DoodleHeart color="#E07A5F" className="absolute -right-3 -top-3 h-7 w-7 rotate-12" />
              <p className="whitespace-pre-wrap font-editorial text-xl italic leading-relaxed text-[#FFF9F0]/92 sm:text-[1.35rem]">
                “{capsule.invitationMessage}”
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <p className="font-hand text-2xl text-[#F2CC8F]">— {capsule.ownerName}</p>
                <span className="font-hand text-lg text-[#E8A598]">
                  (no pressure to sound like Shakespeare!)
                </span>
              </div>
            </div>

            <div className="mt-7 grid gap-4 rounded-2xl border border-[#F2CC8F]/20 bg-[#F2CC8F]/8 p-5 text-xs text-[#FFF9F0]/86 sm:grid-cols-3">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#F2CC8F]" />
                <span>Leave up to <strong>{capsule.maxMemoriesPerContributor} memories</strong> — letters, photos, voice, video, promises, <strong>&amp; inside jokes!</strong></span>
              </div>
              <div className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#E07A5F]" />
                <span>Pinky-promise secret. {capsule.ownerName} can’t peek at a single word before midnight.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#7BB198]" />
                <span>
                  {capsule.status === 'unlocked'
                    ? 'Already unlocked — post-reveal memories welcome!'
                    : `Closes ${formatIST(capsule.sealAt)}`}
                </span>
              </div>
            </div>

            {capsule.status === 'collecting' && (
              <div className="mt-8">
                <CountdownDisplay
                  targetIso={capsule.sealAt}
                  label="Time left to contribute (IST)"
                  tone="dark"
                  compact
                />
              </div>
            )}

            <div className="mt-9 flex flex-col items-center gap-3">
              {canContribute ? (
                <>
                  <Button
                    variant="gold"
                    size="lg"
                    className="w-full sm:w-auto"
                    onClick={() => navigate(`/invite/${capsule.inviteSlug}/join`)}
                  >
                    <Heart className="h-4 w-4" />
                    Leave a Little Piece of Your Heart
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  {savedToken && (
                    <Link
                      to={`/continue/${savedToken}`}
                      className="text-xs text-[#E8CFA1]/80 underline underline-offset-4 hover:text-[#E8CFA1]"
                    >
                      Resume your saved draft or edit your submission
                    </Link>
                  )}
                </>
              ) : (
                <div className="rounded-2xl border border-[#F5F0E6]/15 bg-[#101522]/70 px-6 py-4 text-center text-sm text-[#F5F0E6]/78">
                  <Lock className="mx-auto mb-2 h-5 w-5 text-[#C9A66B]" />
                  This capsule is now sealed and waiting for its reveal on {formatIST(capsule.revealAt)}.
                </div>
              )}

              <p className="mt-2 text-[11px] text-[#F5F0E6]/45">
                No account or password required · Takes only a few quiet minutes
              </p>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
