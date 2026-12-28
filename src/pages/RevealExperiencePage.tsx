import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  RotateCcw,
  Sparkles,
  Lock,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { capsuleService } from '@/services/capsuleService';
import type { Capsule, RevealedMemory } from '@/types';
import { Starfield } from '@/components/brand/Starfield';
import { CapsuleCenterpiece } from '@/components/brand/CapsuleVisual';
import { MemoryCardView } from '@/components/MemoryCardView';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Feedback';

type Phase = 'intro' | 'opening' | 'welcome' | 'memory' | 'complete';

export function RevealExperiencePage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [memories, setMemories] = useState<RevealedMemory[]>([]);
  const [loading, setLoading] = useState(true);
  const [lockedError, setLockedError] = useState<string | null>(null);

  const [phase, setPhase] = useState<Phase>('intro');
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth', { replace: true });
      return;
    }
    if (!user || !id) return;
    setLoading(true);
    Promise.all([
      capsuleService.getOwnerCapsule(user.id, id),
      capsuleService.getRevealedMemories(user.id, id),
    ])
      .then(([cap, mems]) => {
        if (!cap) {
          navigate('/dashboard');
          return;
        }
        setCapsule(cap);
        setMemories(mems);
      })
      .catch((err) => {
        setLockedError(
          err instanceof Error ? err.message : 'This capsule is still sealed.'
        );
      })
      .finally(() => setLoading(false));
  }, [user, authLoading, id, navigate]);

  const startOpening = () => {
    setPhase('opening');
    window.setTimeout(() => {
      setPhase('welcome');
    }, 2400);
  };

  const toggleFav = async (mem: RevealedMemory) => {
    if (!user || !capsule) return;
    const next = await capsuleService.toggleFavorite(
      user.id,
      capsule.id,
      mem.id,
      mem.isFavorite
    );
    setMemories((prev) =>
      prev.map((m) => (m.id === mem.id ? { ...m, isFavorite: next } : m))
    );
    toast(next ? 'Saved to Favorites' : 'Removed from Favorites', {
      kind: 'success',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen surface-midnight flex items-center justify-center p-6">
        <Skeleton className="h-96 w-full max-w-xl" />
      </div>
    );
  }

  if (lockedError || !capsule) {
    return (
      <div className="min-h-screen surface-midnight relative flex flex-col items-center justify-center px-4 text-center text-[#F5F0E6]">
        <Starfield count={48} />
        <div className="relative z-10 max-w-md">
          <Lock className="mx-auto mb-4 h-10 w-10 text-[#C9A66B]" />
          <h1 className="font-serif-display text-3xl">Not time just yet</h1>
          <p className="mt-3 text-sm text-[#F5F0E6]/72">
            {lockedError || 'This capsule remains sealed until its scheduled reveal.'}
          </p>
          <Button
            variant="gold"
            className="mt-7"
            onClick={() => navigate(id ? `/capsules/${id}/waiting` : '/dashboard')}
          >
            Go to Waiting Room
          </Button>
        </div>
      </div>
    );
  }

  const activeMemory = memories[currentIndex];

  return (
    <div className="min-h-screen surface-midnight relative flex flex-col overflow-hidden text-[#F5F0E6]">
      <Starfield count={78} />

      {/* Expanding golden light burst during opening sequence */}
      <AnimatePresence>
        {phase === 'opening' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.25 }}
            animate={{ opacity: [0, 0.9, 0.25], scale: [0.3, 2.4, 3.2] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.3, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center"
          >
            <div className="h-80 w-80 rounded-full bg-[radial-gradient(circle,#FFF6DE_0%,rgba(201,166,107,0.75)_35%,transparent_72%)] blur-2xl" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top minimal controls */}
      <header className="relative z-30 flex items-center justify-between px-5 py-5 sm:px-8">
        <Link
          to={`/capsules/${capsule.id}`}
          className="inline-flex items-center gap-1.5 text-xs text-[#F5F0E6]/68 transition hover:text-[#E8CFA1]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Exit
        </Link>

        <div className="flex items-center gap-4">
          {phase !== 'intro' && (
            <button
              type="button"
              onClick={() => {
                setCurrentIndex(0);
                setPhase('intro');
              }}
              className="inline-flex items-center gap-1 text-xs text-[#F5F0E6]/65 transition hover:text-[#E8CFA1]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate(`/capsules/${capsule.id}/archive`)}
            className="text-xs text-[#E8CFA1] underline underline-offset-4 hover:text-white"
          >
            Skip to Archive
          </button>
        </div>
      </header>

      <main className="relative z-20 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 pb-16 pt-4 sm:px-6">
        <AnimatePresence mode="wait">
          {/* PHASE 1: INTRO */}
          {phase === 'intro' && (
            <motion.div
              key="phase-intro"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, filter: 'blur(6px)' }}
              transition={{ duration: 0.8 }}
              className="flex flex-col items-center text-center"
            >
              <CapsuleCenterpiece state="glowing" size="lg" />
              <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.26em] text-[#C9A66B]">
                The Wait Is Over
              </p>
              <h1 className="mt-2 font-serif-display text-3xl font-normal sm:text-5xl">
                {capsule.title}
              </h1>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#F5F0E6]/72">
                {memories.length === 0
                  ? 'No memories were submitted yet.'
                  : `${memories.length} piece${memories.length === 1 ? '' : 's'} of love, memory, and laughter are waiting inside.`}
              </p>
              <Button variant="gold" size="lg" className="mt-9" onClick={startOpening}>
                <Sparkles className="h-4 w-4" />
                Open the Capsule
              </Button>
            </motion.div>
          )}

          {/* PHASE 2: OPENING ANIMATION */}
          {phase === 'opening' && (
            <motion.div
              key="phase-opening"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, filter: 'blur(8px)' }}
              className="flex flex-col items-center text-center"
            >
              <CapsuleCenterpiece state="opening" size="lg" />
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="mt-6 font-editorial text-2xl italic text-[#F5E1BA]"
              >
                Unsealing what was kept safe for you...
              </motion.p>
            </motion.div>
          )}

          {/* PHASE 3: EMOTIONAL WELCOME */}
          {phase === 'welcome' && (
            <motion.div
              key="phase-welcome"
              initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-2xl text-center"
            >
              <p className="font-hand text-3xl text-[#C9A66B] sm:text-4xl">
                Dear {capsule.ownerName},
              </p>
              <h2 className="mt-4 font-serif-display text-3xl font-normal leading-snug sm:text-5xl">
                You have people who remember you, cherish you, and left pieces of themselves here.
              </h2>
              <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-[#F5F0E6]/72">
                Take your time. Each memory opens one by one in a gentle, random order. Voice and video clips will wait for your tap before playing.
              </p>
              <div className="mt-10 flex flex-wrap justify-center gap-3">
                {memories.length > 0 ? (
                  <Button
                    variant="gold"
                    size="lg"
                    onClick={() => {
                      setCurrentIndex(0);
                      setPhase('memory');
                    }}
                  >
                    Unwrap First Memory
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    variant="gold"
                    size="lg"
                    onClick={() => navigate(`/capsules/${capsule.id}/archive`)}
                  >
                    Enter Archive
                  </Button>
                )}
              </div>
            </motion.div>
          )}

          {/* PHASE 4: INDIVIDUAL MEMORY REVEAL */}
          {phase === 'memory' && activeMemory && (
            <motion.div
              key={`mem-${activeMemory.id}`}
              initial={{ opacity: 0, y: 28, scale: 0.97, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -18, scale: 0.97 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-3xl space-y-6"
            >
              <div className="flex items-center justify-between text-xs text-[#E8CFA1]/80">
                <span className="uppercase tracking-[0.2em]">
                  Memory {currentIndex + 1} of {memories.length}
                </span>
                <div className="flex gap-1.5">
                  {memories.map((m, idx) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      aria-label={`Jump to memory ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === currentIndex
                          ? 'w-7 bg-[#C9A66B]'
                          : 'w-2 bg-[#F5F0E6]/25 hover:bg-[#F5F0E6]/50'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <MemoryCardView
                memory={activeMemory}
                tone="dark"
                showFavorite
                showDownloads
                onToggleFavorite={() => void toggleFav(activeMemory)}
              />

              <div className="flex items-center justify-between gap-4 pt-2">
                <Button
                  variant="outlineLight"
                  size="md"
                  disabled={currentIndex === 0}
                  onClick={() => {
                    setCurrentIndex((i) => Math.max(0, i - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </Button>

                {currentIndex < memories.length - 1 ? (
                  <Button
                    variant="gold"
                    size="md"
                    onClick={() => {
                      setCurrentIndex((i) => i + 1);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    Next Memory
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    variant="gold"
                    size="md"
                    onClick={() => setPhase('complete')}
                  >
                    Finish Reveal
                    <Sparkles className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </motion.div>
          )}

          {/* PHASE 5: CLOSING */}
          {phase === 'complete' && (
            <motion.div
              key="phase-complete"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-xl text-center"
            >
              <Sparkles className="mx-auto mb-4 h-10 w-10 text-[#C9A66B]" />
              <h2 className="font-serif-display text-3xl sm:text-5xl">
                Every memory is yours to keep.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#F5F0E6]/74">
                Revisit these moments anytime inside your Living Memory Archive — filter by friend, browse the timeline, save favorites, or discover one at random whenever you need a reminder of who loves you.
              </p>
              <div className="mt-9 flex flex-wrap justify-center gap-3">
                <Button
                  variant="gold"
                  size="lg"
                  onClick={() => navigate(`/capsules/${capsule.id}/archive`)}
                >
                  <BookOpen className="h-4 w-4" />
                  Enter Living Archive
                </Button>
                <Button
                  variant="outlineLight"
                  size="lg"
                  onClick={() => {
                    setCurrentIndex(0);
                    setPhase('memory');
                  }}
                >
                  <RotateCcw className="h-4 w-4" />
                  Revisit Memories
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
