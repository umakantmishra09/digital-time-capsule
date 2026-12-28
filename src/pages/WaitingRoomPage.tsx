import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Lock, Sparkles, Users, Copy, Check } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { capsuleService } from '@/services/capsuleService';
import { copyToClipboard, formatIST } from '@/lib/utils';
import type { Capsule, OwnerCapsuleStats } from '@/types';
import { Starfield } from '@/components/brand/Starfield';
import { CapsuleCenterpiece } from '@/components/brand/CapsuleVisual';
import { CountdownDisplay } from '@/components/CountdownDisplay';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Feedback';

export function WaitingRoomPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [stats, setStats] = useState<OwnerCapsuleStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const load = async () => {
    if (!user || !id) return;
    try {
      const cap = await capsuleService.getOwnerCapsule(user.id, id);
      if (!cap) {
        navigate('/dashboard');
        return;
      }
      const st = await capsuleService.getOwnerCapsuleStats(user.id, id);
      setCapsule(cap);
      setStats(st);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth', { replace: true });
      return;
    }
    if (user && id) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading, id]);

  if (loading || !capsule) {
    return (
      <div className="min-h-screen surface-midnight flex items-center justify-center p-6">
        <Skeleton className="h-96 w-full max-w-xl" />
      </div>
    );
  }

  const isUnlocked = capsule.status === 'unlocked';
  const inviteUrl = `${window.location.origin}/invite/${capsule.inviteSlug}`;

  return (
    <div className="min-h-screen surface-midnight relative flex flex-col overflow-hidden text-[#F5F0E6]">
      <Starfield count={72} />

      {/* Top minimal bar */}
      <header className="relative z-20 flex items-center justify-between px-5 py-5 sm:px-8">
        <Link
          to={`/capsules/${capsule.id}`}
          className="inline-flex items-center gap-1.5 text-xs text-[#F5F0E6]/70 transition hover:text-[#E8CFA1]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Dashboard
        </Link>
        <StatusBadge status={capsule.status} tone="dark" />
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 pb-16 pt-4 text-center sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        >
          <CapsuleCenterpiece
            state={isUnlocked ? 'glowing' : capsule.status === 'sealed' ? 'glowing' : 'sealed'}
            size="lg"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.8 }}
          className="mt-4"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#C9A66B]">
            {capsule.editionLabel}
          </p>
          <h1 className="mt-2 font-serif-display text-3xl font-normal tracking-tight sm:text-5xl">
            {capsule.title}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#F5F0E6]/68">
            {isUnlocked
              ? 'The moment has arrived. Every memory gathered for you is waiting inside.'
              : capsule.status === 'sealed'
              ? 'Collection has closed. Your capsule rests quietly until the reveal hour.'
              : 'Pieces of love are gathering in silence. Everything remains sealed until midnight.'}
          </p>
        </motion.div>

        {/* Stats pill */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-4 rounded-full border border-[#C9A66B]/22 bg-[#171E2D]/65 px-6 py-2.5 text-xs backdrop-blur-md">
          <span className="inline-flex items-center gap-1.5 text-[#E8CFA1]">
            <Users className="h-3.5 w-3.5" />
            {stats?.contributorCount ?? 0} contributors
          </span>
          <span className="text-[#F5F0E6]/25">·</span>
          <span className="inline-flex items-center gap-1.5 text-[#F5F0E6]/85">
            {isUnlocked ? (
              <Sparkles className="h-3.5 w-3.5 text-[#C9A66B]" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-[#C9A66B]" />
            )}
            {stats?.submittedMemoryCount ?? 0} {isUnlocked ? 'memories inside' : 'sealed memories'}
          </span>
        </div>

        {/* Countdown or Unlock CTA */}
        <div className="mt-10 w-full">
          {isUnlocked ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center gap-4"
            >
              <Button
                variant="gold"
                size="lg"
                onClick={() => navigate(`/capsules/${capsule.id}/reveal`)}
              >
                <Sparkles className="h-4 w-4" />
                Open Your Time Capsule
              </Button>
              <Link
                to={`/capsules/${capsule.id}/archive`}
                className="text-xs text-[#F5F0E6]/65 underline underline-offset-4 hover:text-[#E8CFA1]"
              >
                Skip straight to the archive
              </Link>
            </motion.div>
          ) : (
            <div className="space-y-6">
              <CountdownDisplay
                targetIso={capsule.revealAt}
                label={`Unlocks ${formatIST(capsule.revealAt)}`}
                tone="dark"
                onComplete={() => void load()}
              />

              {capsule.status === 'collecting' && (
                <Button
                  variant="outlineGold"
                  size="sm"
                  onClick={async () => {
                    if (await copyToClipboard(inviteUrl)) {
                      setCopied(true);
                      toast('Invitation link copied', { kind: 'success' });
                      setTimeout(() => setCopied(false), 2000);
                    }
                  }}
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied Invite Link' : 'Invite One More Person'}
                </Button>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
