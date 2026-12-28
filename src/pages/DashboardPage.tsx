import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Plus,
  Users,
  Lock,
  Sparkles,
  Trash2,
  ArrowRight,
  Clock,
  Wand2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { capsuleService } from '@/services/capsuleService';
import { isSupabaseConfigured } from '@/services/supabaseClient';
import { formatIST } from '@/lib/utils';
import type { Capsule, OwnerCapsuleStats } from '@/types';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { CapsuleCover } from '@/components/brand/CapsuleVisual';
import { Button } from '@/components/ui/Button';
import { Eyebrow, StatusBadge } from '@/components/ui/Badge';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';

export function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [capsules, setCapsules] = useState<Capsule[]>([]);
  const [statsMap, setStatsMap] = useState<Record<string, OwnerCapsuleStats>>({});
  const [deletedCount, setDeletedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const loadDashboard = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [active, deleted] = await Promise.all([
        capsuleService.listOwnerCapsules(user.id, false),
        capsuleService.listOwnerCapsules(user.id, true),
      ]);
      setCapsules(active);
      setDeletedCount(deleted.length);

      const entries = await Promise.all(
        active.map(async (c) => {
          try {
            const st = await capsuleService.getOwnerCapsuleStats(user.id, c.id);
            return [c.id, st] as const;
          } catch {
            return null;
          }
        })
      );
      const map: Record<string, OwnerCapsuleStats> = {};
      for (const e of entries) if (e) map[e[0]] = e[1];
      setStatsMap(map);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load capsules', { kind: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth', { state: { from: '/dashboard' }, replace: true });
      return;
    }
    if (user) void loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const handleSeedDemo = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await capsuleService.seedDemoWorkspace(user);
      toast('Sample capsules ready', {
        description: 'Added one sealed New Year 2027 capsule and one Sample Reveal Preview.',
        kind: 'success',
      });
      await loadDashboard();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not load sample capsules', { kind: 'error' });
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="min-h-screen surface-paper text-[#2A231B]">
      <SandboxBanner />
      <SiteHeader tone="light" />

      <main className="mx-auto min-h-[75vh] max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <Eyebrow className="text-[#806B52]">Personal Sanctuary</Eyebrow>
            <h1 className="mt-2 font-serif-display text-3xl font-normal tracking-tight sm:text-5xl">
              {user ? `Welcome, ${user.fullName.split(' ')[0]}.` : 'My Capsules'}
            </h1>
            <p className="mt-2 text-sm text-[#5F4E40]">
              Watch the contributors sneak in quietly — contents stay locked tighter than your 2018 selfies until reveal.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {deletedCount > 0 && (
              <Link
                to="/settings/recovery"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#806B52]/25 px-4 text-xs font-medium text-[#5C4F40] hover:bg-[#E9DFCD]/60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Recovery ({deletedCount})
              </Link>
            )}
            {!isSupabaseConfigured && (
              <Button variant="outlineDark" size="sm" onClick={handleSeedDemo} disabled={seeding}>
                <Wand2 className="h-3.5 w-3.5" />
                {seeding ? 'Preparing...' : 'Load Sample Capsules'}
              </Button>
            )}
            <Button variant="midnight" onClick={() => navigate('/create')}>
              <Plus className="h-4 w-4" />
              New Time Capsule
            </Button>
          </div>
        </div>

        <div className="mt-10">
          {loading ? (
            <div className="grid gap-6 md:grid-cols-2">
              <Skeleton className="h-80" />
              <Skeleton className="h-80" />
            </div>
          ) : capsules.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-6 w-6" />}
              title="No capsules yet"
              description="Create your New Year 2027 capsule and send one warm link to the people who made this year worth keeping."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Button variant="midnight" onClick={() => navigate('/create')}>
                    <Plus className="h-4 w-4" />
                    Create Your First Capsule
                  </Button>
                  {!isSupabaseConfigured && (
                    <Button variant="outlineDark" onClick={handleSeedDemo} disabled={seeding}>
                      <Wand2 className="h-4 w-4" />
                      Explore Sample Capsules
                    </Button>
                  )}
                </div>
              }
            />
          ) : (
            <div className="grid gap-7 md:grid-cols-2">
              {capsules.map((cap, i) => {
                const st = statsMap[cap.id];
                return (
                  <motion.article
                    key={cap.id}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="surface-letter group flex flex-col overflow-hidden rounded-[2rem] border border-[#806B52]/18 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <Link to={`/capsules/${cap.id}`} className="relative block">
                      <CapsuleCover
                        themePreset={cap.themePreset}
                        coverUrl={cap.coverUrl}
                        title={cap.title}
                        className="aspect-[16/9] rounded-none"
                      />
                      <div className="absolute left-4 top-4">
                        <StatusBadge status={cap.status} tone="dark" />
                      </div>
                    </Link>

                    <div className="flex flex-1 flex-col p-6">
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[#806B52]">
                        {cap.editionLabel}
                      </p>
                      <Link to={`/capsules/${cap.id}`}>
                        <h2 className="mt-1 font-serif-display text-2xl font-medium text-[#2A231B] transition group-hover:text-[#806B52]">
                          {cap.title}
                        </h2>
                      </Link>

                      <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-[#806B52]/14 bg-[#F5F0E6]/75 p-4 text-xs">
                        <div className="flex items-center gap-2.5">
                          <Users className="h-4 w-4 text-[#806B52]" />
                          <div>
                            <p className="font-serif-display text-lg leading-none text-[#2A231B]">
                              {st?.contributorCount ?? 0}
                            </p>
                            <p className="mt-0.5 text-[10px] uppercase tracking-wider text-[#806B52]">
                              Contributors
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          {cap.status === 'unlocked' ? (
                            <Sparkles className="h-4 w-4 text-[#C9A66B]" />
                          ) : (
                            <Lock className="h-4 w-4 text-[#806B52]" />
                          )}
                          <div>
                            <p className="font-serif-display text-lg leading-none text-[#2A231B]">
                              {st?.submittedMemoryCount ?? 0}
                            </p>
                            <p className="mt-0.5 text-[10px] uppercase tracking-wider text-[#806B52]">
                              {cap.status === 'unlocked' ? 'Memories' : 'Sealed Memories'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center gap-1.5 text-xs text-[#5C4F40]">
                        <Clock className="h-3.5 w-3.5 text-[#806B52]" />
                        <span>
                          {cap.status === 'unlocked'
                            ? `Unlocked ${formatIST(cap.revealAt, 'MMM d, yyyy')}`
                            : `Unlocks ${formatIST(cap.revealAt)}`}
                        </span>
                      </div>

                      <div className="mt-6 flex flex-wrap gap-2.5 pt-2">
                        {cap.status === 'unlocked' ? (
                          <>
                            <Button
                              variant="gold"
                              size="sm"
                              onClick={() => navigate(`/capsules/${cap.id}/reveal`)}
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              Open Reveal
                            </Button>
                            <Button
                              variant="outlineDark"
                              size="sm"
                              onClick={() => navigate(`/capsules/${cap.id}/archive`)}
                            >
                              Browse Archive
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              variant="midnight"
                              size="sm"
                              onClick={() => navigate(`/capsules/${cap.id}`)}
                            >
                              Manage Capsule
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="outlineDark"
                              size="sm"
                              onClick={() => navigate(`/capsules/${cap.id}/waiting`)}
                            >
                              Waiting Room
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <SiteFooter tone="light" />
    </div>
  );
}
