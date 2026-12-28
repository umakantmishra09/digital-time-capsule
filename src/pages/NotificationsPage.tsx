import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bell, CheckCheck, Sparkles, Lock, Users } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { capsuleService } from '@/services/capsuleService';
import { formatRelative, cn } from '@/lib/utils';
import type { AppNotification } from '@/types';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { Button } from '@/components/ui/Button';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';

export function NotificationsPage() {
  const { id } = useParams<{ id?: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      setItems(await capsuleService.listNotifications(user.id, id));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth', { replace: true });
      return;
    }
    if (user) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading, id]);

  const unread = items.filter((n) => !n.isRead).length;

  const markAll = async () => {
    if (!user) return;
    await capsuleService.markAllNotificationsRead(user.id);
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const iconFor = (kind: AppNotification['kind']) => {
    if (kind === 'capsule_unlocked' || kind === 'capsule_created') return Sparkles;
    if (kind === 'contributor_joined') return Users;
    return Lock;
  };

  return (
    <div className="min-h-screen surface-paper text-[#2A231B]">
      <SandboxBanner />
      <SiteHeader tone="light" />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to={id ? `/capsules/${id}` : '/dashboard'}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#806B52] hover:text-[#2A231B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif-display text-3xl sm:text-4xl">Notifications</h1>
            <p className="mt-1 text-sm text-[#5C4F40]">
              {unread > 0 ? `${unread} unread update${unread === 1 ? '' : 's'}` : 'All caught up.'}
            </p>
          </div>
          {unread > 0 && (
            <Button variant="outlineDark" size="sm" onClick={markAll}>
              <CheckCheck className="h-4 w-4" />
              Mark all read
            </Button>
          )}
        </div>

        <div className="mt-8 space-y-3">
          {loading ? (
            <>
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-6 w-6" />}
              title="Quiet for now"
              description="You’ll see gentle updates here as contributors join, capsules seal, and reveals unlock."
            />
          ) : (
            items.map((n) => {
              const Icon = iconFor(n.kind);
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={async () => {
                    if (!n.isRead && user) {
                      await capsuleService.markNotificationRead(user.id, n.id);
                      setItems((prev) =>
                        prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x))
                      );
                    }
                    if (n.capsuleId) navigate(`/capsules/${n.capsuleId}`);
                  }}
                  className={cn(
                    'flex w-full items-start gap-4 rounded-2xl border p-5 text-left transition hover:border-[#C9A66B]',
                    n.isRead
                      ? 'border-[#806B52]/14 bg-[#FCF9F2]/70'
                      : 'border-[#C9A66B]/45 bg-[#FCF9F2] shadow-sm'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                      n.isRead ? 'bg-[#E9DFCD] text-[#806B52]' : 'bg-[#101522] text-[#C9A66B]'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-[#2A231B]">{n.title}</p>
                      <span className="shrink-0 text-[11px] text-[#806B52]">
                        {formatRelative(n.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[#5C4F40]">{n.message}</p>
                  </div>
                  {!n.isRead && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#C9A66B]" />}
                </button>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
