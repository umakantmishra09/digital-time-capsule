import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Mail,
  MessageCircle,
  Users,
  EyeOff,
  User,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { capsuleService } from '@/services/capsuleService';
import { copyToClipboard, formatRelative } from '@/lib/utils';
import type { Capsule, OwnerCapsuleStats } from '@/types';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { Button } from '@/components/ui/Button';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';

export function InvitationsPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [stats, setStats] = useState<OwnerCapsuleStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth', { replace: true });
      return;
    }
    if (!user || !id) return;
    Promise.all([
      capsuleService.getOwnerCapsule(user.id, id),
      capsuleService.getOwnerCapsuleStats(user.id, id),
    ])
      .then(([cap, st]) => {
        if (!cap) {
          navigate('/dashboard');
          return;
        }
        setCapsule(cap);
        setStats(st);
      })
      .catch((err) => toast(err instanceof Error ? err.message : 'Load failed', { kind: 'error' }))
      .finally(() => setLoading(false));
  }, [user, authLoading, id, navigate, toast]);

  if (loading || !capsule) {
    return (
      <div className="min-h-screen surface-paper">
        <SiteHeader tone="light" />
        <div className="mx-auto max-w-5xl space-y-6 px-4 py-12">
          <Skeleton className="h-44" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  const inviteUrl = `${window.location.origin}/invite/${capsule.inviteSlug}`;
  const fullMessage = `${capsule.invitationMessage}\n\nLeave your memory here (no account needed): ${inviteUrl}`;

  return (
    <div className="min-h-screen surface-paper text-[#2A231B]">
      <SandboxBanner />
      <SiteHeader tone="light" />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to={`/capsules/${capsule.id}`}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#806B52] hover:text-[#2A231B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {capsule.title}
        </Link>

        <h1 className="font-serif-display text-3xl sm:text-4xl">Invitations &amp; Contributors</h1>
        <p className="mt-2 text-sm text-[#5C4F40]">
          Before reveal, you can see contributor names and submission counts — never memory contents.
        </p>

        {/* Share card */}
        <section className="surface-letter mt-8 rounded-[2rem] border border-[#806B52]/18 p-6 sm:p-8">
          <h2 className="font-serif-display text-xl">Share your invitation</h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              readOnly
              value={inviteUrl}
              className="flex-1 rounded-xl border border-[#806B52]/24 bg-[#F5F0E6] px-4 py-3 text-xs text-[#2A231B]"
            />
            <Button
              variant="midnight"
              onClick={async () => {
                if (await copyToClipboard(inviteUrl)) {
                  setCopied(true);
                  toast('Link copied', { kind: 'success' });
                  setTimeout(() => setCopied(false), 2000);
                }
              }}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy Link'}
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(fullMessage)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#806B52]/25 bg-white px-4 py-2 text-xs font-medium text-[#2A231B] hover:border-[#C9A66B]"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#6A836B]" />
              WhatsApp
            </a>
            <a
              href={`mailto:?subject=${encodeURIComponent(`You're invited to "${capsule.title}"`)}&body=${encodeURIComponent(fullMessage)}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#806B52]/25 bg-white px-4 py-2 text-xs font-medium text-[#2A231B] hover:border-[#C9A66B]"
            >
              <Mail className="h-3.5 w-3.5 text-[#806B52]" />
              Email
            </a>
            <Button
              variant="outlineDark"
              size="sm"
              onClick={async () => {
                if (await copyToClipboard(fullMessage)) {
                  toast('Full invitation message copied', { kind: 'success' });
                }
              }}
            >
              Copy Full Note
            </Button>
          </div>
        </section>

        {/* Roster */}
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif-display text-2xl">
              Contributors ({stats?.contributorCount ?? 0})
            </h2>
            <span className="text-xs text-[#806B52]">
              {stats?.submittedMemoryCount ?? 0} total submitted memories
            </span>
          </div>

          {!stats || stats.contributors.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="Waiting for your first contributor"
              description="Share the invitation link above. As soon as someone joins, their name and count will appear here quietly."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {stats.contributors.map((ct) => (
                <div
                  key={ct.id}
                  className="surface-letter flex items-center justify-between gap-4 rounded-2xl border border-[#806B52]/16 p-5"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E9DFCD] text-[#806B52]">
                      {ct.displayMode === 'anonymous' ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#2A231B]">{ct.realName}</p>
                      <p className="text-xs text-[#806B52]">
                        {ct.displayMode === 'anonymous'
                          ? 'Appears Anonymous at reveal'
                          : 'Shows real name'}
                        {ct.relationshipNote ? ` · ${ct.relationshipNote}` : ''}
                      </p>
                      <p className="text-[11px] text-[#806B52]/75">
                        Joined {formatRelative(ct.joinedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-serif-display text-2xl leading-none text-[#2A231B]">
                      {ct.submittedCount}
                    </p>
                    <p className="mt-0.5 text-[10px] uppercase tracking-wider text-[#806B52]">
                      {ct.submittedCount === 1 ? 'Memory' : 'Memories'}
                    </p>
                    {ct.draftCount > 0 && (
                      <p className="mt-1 text-[10px] text-[#806B52]">+{ct.draftCount} draft</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
