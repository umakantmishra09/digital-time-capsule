import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Copy,
  Check,
  Heart,
  Lock,
  Settings,
  Sparkles,
  Users,
  BookOpen,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { capsuleService } from '@/services/capsuleService';
import { copyToClipboard, formatIST, formatRelative } from '@/lib/utils';
import type { Capsule, CapsuleEvent, OwnerCapsuleStats } from '@/types';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { CapsuleCover } from '@/components/brand/CapsuleVisual';
import { CountdownDisplay } from '@/components/CountdownDisplay';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Feedback';

export function CapsuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [stats, setStats] = useState<OwnerCapsuleStats | null>(null);
  const [events, setEvents] = useState<CapsuleEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const load = async () => {
    if (!user || !id) return;
    setLoading(true);
    try {
      const cap = await capsuleService.getOwnerCapsule(user.id, id);
      if (!cap) {
        toast('Capsule not found', { kind: 'error' });
        navigate('/dashboard');
        return;
      }
      const [st, evts] = await Promise.all([
        capsuleService.getOwnerCapsuleStats(user.id, id),
        capsuleService.listEvents(user.id, id),
      ]);
      setCapsule(cap);
      setStats(st);
      setEvents(evts);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load capsule', { kind: 'error' });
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
      <div className="min-h-screen surface-paper">
        <SiteHeader tone="light" />
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-12">
          <Skeleton className="h-56" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  const inviteUrl = `${window.location.origin}/invite/${capsule.inviteSlug}`;

  const subNav = [
    { to: `/capsules/${capsule.id}`, label: 'Overview', icon: Clock, active: true },
    { to: `/capsules/${capsule.id}/invitations`, label: 'Invitations', icon: Users },
    { to: `/capsules/${capsule.id}/waiting`, label: 'Waiting Room', icon: Lock },
    ...(capsule.status === 'unlocked'
      ? [
          { to: `/capsules/${capsule.id}/archive`, label: 'Archive', icon: BookOpen },
          { to: `/capsules/${capsule.id}/favorites`, label: 'Favorites', icon: Heart },
        ]
      : []),
    { to: `/capsules/${capsule.id}/notifications`, label: 'Notifications', icon: Bell },
    { to: `/capsules/${capsule.id}/settings`, label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen surface-paper text-[#2A231B]">
      <SandboxBanner />
      <SiteHeader tone="light" />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to="/dashboard"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#806B52] hover:text-[#2A231B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Capsules
        </Link>

        {/* Hero Banner */}
        <section className="overflow-hidden rounded-[2.25rem] border border-[#806B52]/20 bg-[#101522] text-[#F5F0E6] shadow-2xl">
          <div className="grid lg:grid-cols-12">
            <div className="relative lg:col-span-5">
              <CapsuleCover
                themePreset={capsule.themePreset}
                coverUrl={capsule.coverUrl}
                title={capsule.title}
                className="h-64 w-full rounded-none lg:h-full"
              />
            </div>
            <div className="flex flex-col justify-between p-6 sm:p-9 lg:col-span-7">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <StatusBadge status={capsule.status} tone="dark" />
                  <span className="text-xs text-[#F5F0E6]/55">{capsule.editionLabel}</span>
                </div>
                <h1 className="mt-4 font-serif-display text-3xl font-normal sm:text-4xl">
                  {capsule.title}
                </h1>
                <p className="mt-2 text-sm text-[#F5F0E6]/70">
                  Created by {capsule.ownerName} · Unlocks {formatIST(capsule.revealAt)}
                </p>
              </div>

              <div className="mt-8">
                {capsule.status === 'unlocked' ? (
                  <div className="flex flex-wrap gap-3">
                    <Button
                      variant="gold"
                      size="lg"
                      onClick={() => navigate(`/capsules/${capsule.id}/reveal`)}
                    >
                      <Sparkles className="h-4 w-4" />
                      {capsule.firstOpenedAt ? 'Replay Cinematic Reveal' : 'Begin the Reveal'}
                    </Button>
                    <Button
                      variant="outlineLight"
                      size="lg"
                      onClick={() => navigate(`/capsules/${capsule.id}/archive`)}
                    >
                      Enter Archive
                    </Button>
                  </div>
                ) : (
                  <CountdownDisplay
                    targetIso={capsule.revealAt}
                    label="Countdown to Reveal (IST)"
                    tone="dark"
                    compact
                    onComplete={() => void load()}
                  />
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Sub navigation */}
        <nav className="mt-6 flex flex-wrap gap-2 pb-1">
          {subNav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition ${
                item.active
                  ? 'border-[#101522] bg-[#101522] text-[#F5F0E6]'
                  : 'border-[#806B52]/20 bg-[#FCF9F2] text-[#5C4F40] hover:border-[#C9A66B]'
              }`}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Stats row */}
        <section className="mt-8 grid gap-5 sm:grid-cols-3">
          <div className="surface-letter rounded-3xl border border-[#806B52]/16 p-6">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#806B52]">Contributors</p>
            <p className="mt-2 font-serif-display text-4xl text-[#2A231B]">
              {stats?.contributorCount ?? 0}
            </p>
            <p className="mt-1 text-xs text-[#5C4F40]">People invited into this capsule</p>
          </div>
          <div className="surface-letter rounded-3xl border border-[#806B52]/16 p-6">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#806B52]">
              {capsule.status === 'unlocked' ? 'Submitted Memories' : 'Sealed Memories'}
            </p>
            <p className="mt-2 font-serif-display text-4xl text-[#2A231B]">
              {stats?.submittedMemoryCount ?? 0}
            </p>
            <p className="mt-1 text-xs text-[#5C4F40]">
              {stats?.draftCount ? `+ ${stats.draftCount} draft(s) in progress` : 'Ready to be discovered'}
            </p>
          </div>
          <div className="surface-letter rounded-3xl border border-[#806B52]/16 p-6">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#806B52]">Privacy Shield</p>
            <p className="mt-2 flex items-center gap-2 font-serif-display text-2xl text-[#2A231B]">
              {capsule.status === 'unlocked' ? (
                <>
                  <Sparkles className="h-5 w-5 text-[#C9A66B]" /> Opened
                </>
              ) : (
                <>
                  <Lock className="h-5 w-5 text-[#806B52]" /> Locked Tight
                </>
              )}
            </p>
            <p className="mt-2 text-xs text-[#5C4F40]">
              {capsule.status === 'unlocked'
                ? 'All memories are now available in your archive.'
                : 'No content or media can be read before midnight.'}
            </p>
          </div>
        </section>

        {/* Share link + Privacy notice */}
        <section className="mt-8 grid gap-7 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="surface-letter rounded-[2rem] border border-[#806B52]/18 p-6 sm:p-8">
              <h2 className="font-serif-display text-2xl">Invitation Link</h2>
              <p className="mt-1 text-sm text-[#5C4F40]">
                Friends open this link directly — no sign-up or password required.
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <input
                  readOnly
                  value={inviteUrl}
                  className="flex-1 rounded-xl border border-[#806B52]/22 bg-[#F5F0E6] px-4 py-3 text-xs text-[#2A231B]"
                />
                <Button
                  variant="midnight"
                  onClick={async () => {
                    const ok = await copyToClipboard(inviteUrl);
                    if (ok) {
                      setCopied(true);
                      toast('Invitation link copied', { kind: 'success' });
                      setTimeout(() => setCopied(false), 2200);
                    }
                  }}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  to={`/invite/${capsule.inviteSlug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#806B52] underline underline-offset-4 hover:text-[#2A231B]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open contributor view
                </Link>
                <Link
                  to={`/capsules/${capsule.id}/invitations`}
                  className="text-xs font-medium text-[#806B52] underline underline-offset-4 hover:text-[#2A231B]"
                >
                  View contributor roster &amp; share templates
                </Link>
              </div>
            </div>

            {capsule.status !== 'unlocked' && (
              <div className="rounded-[2rem] border border-[#C9A66B]/30 bg-[#101522] p-7 text-[#F5F0E6]">
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#C9A66B]/16 text-[#C9A66B]">
                    <Lock className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-serif-display text-xl">Memories are safely hidden</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#F5F0E6]/72">
                      Until {formatIST(capsule.revealAt)}, neither the interface nor the backend will return memory text, captions, photos, audio, or video. Early manual sealing and early unlocking are intentionally impossible.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Activity log */}
          <div className="lg:col-span-5">
            <div className="surface-letter rounded-[2rem] border border-[#806B52]/18 p-6 sm:p-8">
              <h2 className="font-serif-display text-2xl">Quiet Activity</h2>
              <p className="mt-1 text-xs text-[#806B52]">
                Lifecycle moments — never revealing message content.
              </p>
              <div className="mt-5 space-y-4">
                {events.length === 0 ? (
                  <p className="text-xs text-[#806B52]">No activity yet.</p>
                ) : (
                  events.slice(0, 8).map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-start gap-3 border-b border-[#806B52]/12 pb-3 last:border-b-0 last:pb-0"
                    >
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#C9A66B]" />
                      <div>
                        <p className="text-sm text-[#2A231B]">{ev.summary}</p>
                        <p className="text-[11px] text-[#806B52]">{formatRelative(ev.createdAt)}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
