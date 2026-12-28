import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Grid,
  Heart,
  Lock,
  Shuffle,
  Sparkles,
  User,
} from 'lucide-react';
import { MEMORY_CATEGORIES, MEMORY_TYPE_MAP } from '@/lib/constants';
import { cn, formatIST } from '@/lib/utils';
import { capsuleService } from '@/services/capsuleService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Capsule, RevealedMemory } from '@/types';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { MemoryTypeIcon } from '@/components/MemoryIcon';
import { MemoryCardView } from '@/components/MemoryCardView';
import { Button } from '@/components/ui/Button';
import { Eyebrow } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';

export function ArchivePage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [memories, setMemories] = useState<RevealedMemory[]>([]);
  const [loading, setLoading] = useState(true);
  const [lockedError, setLockedError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<'gallery' | 'timeline'>('gallery');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedAuthor, setSelectedAuthor] = useState<string>('All');
  const [randomMemory, setRandomMemory] = useState<RevealedMemory | null>(null);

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
        setLockedError(err instanceof Error ? err.message : 'Capsule is still sealed.');
      })
      .finally(() => setLoading(false));
  }, [user, authLoading, id, navigate]);

  const authors = useMemo(() => {
    return Array.from(new Set(memories.map((m) => m.displayAuthor)));
  }, [memories]);

  const filtered = useMemo(() => {
    return memories
      .filter((m) => (selectedCategory === 'All' ? true : m.category === selectedCategory))
      .filter((m) => (selectedAuthor === 'All' ? true : m.displayAuthor === selectedAuthor))
      .sort((a, b) => {
        if (viewMode === 'timeline') {
          const dA = new Date(a.memoryDate || a.submittedAt || a.createdAt).getTime();
          const dB = new Date(b.memoryDate || b.submittedAt || b.createdAt).getTime();
          return dB - dA;
        }
        return 0;
      });
  }, [memories, selectedCategory, selectedAuthor, viewMode]);

  const toggleFav = async (mem: RevealedMemory) => {
    if (!user || !capsule) return;
    const next = await capsuleService.toggleFavorite(
      user.id,
      capsule.id,
      mem.id,
      mem.isFavorite
    );
    setMemories((prev) => prev.map((m) => (m.id === mem.id ? { ...m, isFavorite: next } : m)));
    if (randomMemory?.id === mem.id) {
      setRandomMemory({ ...randomMemory, isFavorite: next });
    }
    toast(next ? 'Added to Favorites' : 'Removed from Favorites', { kind: 'success' });
  };

  if (loading) {
    return (
      <div className="min-h-screen surface-paper">
        <SiteHeader tone="light" />
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-12">
          <Skeleton className="h-32" />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
          </div>
        </div>
      </div>
    );
  }

  if (lockedError || !capsule) {
    return (
      <div className="min-h-screen surface-midnight flex flex-col items-center justify-center px-4 text-center text-[#F5F0E6]">
        <Lock className="mb-4 h-10 w-10 text-[#C9A66B]" />
        <h1 className="font-serif-display text-3xl">Archive Sealed</h1>
        <p className="mt-2 max-w-md text-sm text-[#F5F0E6]/70">
          {lockedError || 'Your living memory archive unlocks automatically at reveal time.'}
        </p>
        <Button
          variant="gold"
          className="mt-6"
          onClick={() => navigate(id ? `/capsules/${id}/waiting` : '/dashboard')}
        >
          Visit Waiting Room
        </Button>
      </div>
    );
  }

  const favCount = memories.filter((m) => m.isFavorite).length;

  return (
    <div className="min-h-screen surface-paper text-[#2A231B]">
      <SandboxBanner />
      <SiteHeader tone="light" />

      <main className="mx-auto min-h-[75vh] max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to={`/capsules/${capsule.id}`}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#806B52] hover:text-[#2A231B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Capsule Overview
        </Link>

        {/* Archive Header */}
        <div className="flex flex-col items-start justify-between gap-6 border-b border-[#806B52]/16 pb-8 lg:flex-row lg:items-end">
          <div>
            <Eyebrow className="text-[#806B52]">Living Memory Archive</Eyebrow>
            <h1 className="mt-2 font-serif-display text-3xl font-normal sm:text-5xl">
              {capsule.title}
            </h1>
            <p className="mt-2 text-sm text-[#5C4F40]">
              {memories.length} treasured memor{memories.length === 1 ? 'y' : 'ies'} from {authors.length}{' '}
              {authors.length === 1 ? 'person' : 'people'}.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {memories.length > 0 && (
              <Button
                variant="gold"
                size="sm"
                onClick={() => {
                  const pick = memories[Math.floor(Math.random() * memories.length)];
                  setRandomMemory(pick);
                }}
              >
                <Shuffle className="h-3.5 w-3.5" />
                Surprise Me
              </Button>
            )}
            <Button
              variant="outlineDark"
              size="sm"
              onClick={() => navigate(`/capsules/${capsule.id}/favorites`)}
            >
              <Heart className="h-3.5 w-3.5" />
              Favorites ({favCount})
            </Button>
            <Button
              variant="midnight"
              size="sm"
              onClick={() => navigate(`/capsules/${capsule.id}/reveal`)}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Replay Reveal
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {['All', ...MEMORY_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs transition',
                  selectedCategory === cat
                    ? 'border-[#101522] bg-[#101522] text-[#F5F0E6]'
                    : 'border-[#806B52]/20 bg-[#FCF9F2] text-[#5C4F40] hover:border-[#C9A66B]'
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <select
              value={selectedAuthor}
              onChange={(e) => setSelectedAuthor(e.target.value)}
              className="rounded-full border border-[#806B52]/22 bg-[#FCF9F2] px-4 py-1.5 text-xs text-[#2A231B] focus:border-[#C9A66B] focus:outline-none"
            >
              <option value="All">Everyone</option>
              {authors.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <div className="flex rounded-full border border-[#806B52]/20 bg-[#FCF9F2] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('gallery')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs',
                  viewMode === 'gallery' ? 'bg-[#101522] text-[#F5F0E6]' : 'text-[#5C4F40]'
                )}
              >
                <Grid className="h-3 w-3" /> Gallery
              </button>
              <button
                type="button"
                onClick={() => setViewMode('timeline')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs',
                  viewMode === 'timeline' ? 'bg-[#101522] text-[#F5F0E6]' : 'text-[#5C4F40]'
                )}
              >
                <Calendar className="h-3 w-3" /> Timeline
              </button>
            </div>
          </div>
        </div>

        {/* Memory Cards */}
        <div className="mt-8">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-6 w-6" />}
              title="No memories match this filter"
              description="Try another category or contributor to rediscover the full archive."
            />
          ) : viewMode === 'gallery' ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((mem, idx) => {
                const meta = MEMORY_TYPE_MAP[mem.memoryType];
                const coverPhoto = mem.media.find((m) => m.mediaType === 'photo' && m.url);
                return (
                  <motion.article
                    key={mem.id}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="surface-letter group flex flex-col overflow-hidden rounded-[1.75rem] border border-[#806B52]/18 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    {coverPhoto && (
                      <Link to={`/capsules/${capsule.id}/archive/${mem.id}`} className="overflow-hidden">
                        <img
                          src={coverPhoto.url}
                          alt={coverPhoto.caption || mem.title}
                          className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </Link>
                    )}

                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#806B52]">
                          <MemoryTypeIcon type={mem.memoryType} className="h-3.5 w-3.5 text-[#C9A66B]" />
                          {meta.shortLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => void toggleFav(mem)}
                          aria-label="Toggle favorite"
                          className="rounded-full p-1.5 text-[#806B52] transition hover:bg-[#E9DFCD]"
                        >
                          <Heart
                            className={cn('h-4 w-4', mem.isFavorite && 'fill-[#C9A66B] text-[#C9A66B]')}
                          />
                        </button>
                      </div>

                      <Link to={`/capsules/${capsule.id}/archive/${mem.id}`} className="mt-2 block flex-1">
                        <h2 className="font-serif-display text-xl font-medium leading-snug text-[#2A231B] transition group-hover:text-[#806B52]">
                          {mem.title || meta.label}
                        </h2>
                        {mem.body && (
                          <p className="mt-2 line-clamp-3 font-editorial text-base leading-relaxed text-[#5C4F40]">
                            {mem.body}
                          </p>
                        )}
                      </Link>

                      <div className="mt-5 flex items-center justify-between border-t border-[#806B52]/12 pt-4 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-hand text-xl text-[#806B52]">
                          <User className="h-3.5 w-3.5 text-[#C9A66B]" />
                          {mem.displayAuthor}
                        </span>
                        <span className="rounded-full bg-[#E9DFCD]/80 px-2.5 py-0.5 text-[10px] text-[#5C462F]">
                          {mem.category}
                        </span>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          ) : (
            <div className="relative space-y-6 border-l border-[#C9A66B]/40 pl-6 sm:pl-9">
              {filtered.map((mem) => (
                <div key={mem.id} className="relative">
                  <span className="absolute -left-[31px] top-6 h-3 w-3 rounded-full border-2 border-[#F5F0E6] bg-[#C9A66B] sm:-left-[43px]" />
                  <p className="mb-2 text-xs uppercase tracking-[0.16em] text-[#806B52]">
                    {formatIST(mem.memoryDate || mem.submittedAt || mem.createdAt, 'MMMM d, yyyy')}
                  </p>
                  <Link
                    to={`/capsules/${capsule.id}/archive/${mem.id}`}
                    className="surface-letter block rounded-3xl border border-[#806B52]/18 p-6 transition hover:border-[#C9A66B]"
                  >
                    <h2 className="font-serif-display text-2xl">{mem.title}</h2>
                    <p className="mt-2 line-clamp-2 font-editorial text-lg text-[#5C4F40]">
                      {mem.body}
                    </p>
                    <p className="mt-3 font-hand text-xl text-[#C9A66B]">— {mem.displayAuthor}</p>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Post-reveal invite banner */}
        {capsule.allowPostRevealContributions && (
          <section className="mt-14 rounded-3xl border border-[#C9A66B]/30 bg-[#101522] p-7 text-center text-[#F5F0E6]">
            <p className="font-hand text-2xl text-[#C9A66B]">The scrapbook stays open</p>
            <h2 className="mt-1 font-serif-display text-2xl">Want to keep adding memories?</h2>
            <p className="mx-auto mt-2 max-w-md text-xs text-[#F5F0E6]/70">
              Post-reveal contributions are enabled for this capsule.
            </p>
            <Link to={`/invite/${capsule.inviteSlug}`} className="mt-5 inline-block">
              <Button variant="gold" size="sm">Open Contribution Link</Button>
            </Link>
          </section>
        )}
      </main>

      {/* Random Memory Discovery Modal */}
      <Modal
        open={Boolean(randomMemory)}
        onClose={() => setRandomMemory(null)}
        tone="light"
        className="max-w-2xl"
      >
        {randomMemory && (
          <div className="space-y-4">
            <MemoryCardView
              memory={randomMemory}
              showFavorite
              showDownloads
              onToggleFavorite={() => void toggleFav(randomMemory)}
              className="border-0 p-0 shadow-none"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outlineDark"
                size="sm"
                onClick={() => {
                  const pool = memories.filter((m) => m.id !== randomMemory.id);
                  if (pool.length === 0) return;
                  setRandomMemory(pool[Math.floor(Math.random() * pool.length)]);
                }}
              >
                <Shuffle className="h-3.5 w-3.5" />
                Another Random Memory
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <SiteFooter tone="light" />
    </div>
  );
}
