import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, RotateCcw, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { capsuleService } from '@/services/capsuleService';
import { formatIST } from '@/lib/utils';
import type { Capsule } from '@/types';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';

export function RecoveryPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [deleted, setDeleted] = useState<Capsule[]>([]);
  const [loading, setLoading] = useState(true);
  const [targetPurge, setTargetPurge] = useState<Capsule | null>(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      setDeleted(await capsuleService.listOwnerCapsules(user.id, true));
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
  }, [user, authLoading]);

  return (
    <div className="min-h-screen surface-paper text-[#2A231B]">
      <SandboxBanner />
      <SiteHeader tone="light" />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to="/dashboard"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#806B52] hover:text-[#2A231B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Capsules
        </Link>

        <h1 className="font-serif-display text-3xl sm:text-4xl">Recovery Bin</h1>
        <p className="mt-2 text-sm text-[#5C4F40]">
          Deleted capsules remain recoverable for 30 days before permanent deletion.
        </p>

        <div className="mt-8 space-y-4">
          {loading ? (
            <Skeleton className="h-28" />
          ) : deleted.length === 0 ? (
            <EmptyState
              icon={<Trash2 className="h-6 w-6" />}
              title="Recovery bin is empty"
              description="Any capsule you remove stays here for 30 days in case you change your mind."
            />
          ) : (
            deleted.map((cap) => (
              <div
                key={cap.id}
                className="surface-letter flex flex-col justify-between gap-4 rounded-2xl border border-[#806B52]/18 p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <h2 className="font-serif-display text-xl">{cap.title}</h2>
                  <p className="mt-1 text-xs text-[#806B52]">
                    {cap.purgeAfter
                      ? `Scheduled for permanent removal on ${formatIST(cap.purgeAfter, 'MMM d, yyyy')}`
                      : 'Soft-deleted'}
                  </p>
                </div>
                <div className="flex gap-2.5">
                  <Button
                    variant="midnight"
                    size="sm"
                    onClick={async () => {
                      if (!user) return;
                      await capsuleService.restoreCapsule(user.id, cap.id);
                      toast('Capsule restored', { kind: 'success' });
                      await load();
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setTargetPurge(cap)}
                  >
                    Delete Forever
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        <ConfirmDialog
          open={Boolean(targetPurge)}
          onClose={() => setTargetPurge(null)}
          onConfirm={async () => {
            if (!user || !targetPurge) return;
            await capsuleService.permanentlyDeleteCapsule(user.id, targetPurge.id);
            toast('Capsule permanently deleted', { kind: 'info' });
            setTargetPurge(null);
            await load();
          }}
          title="Permanently delete this capsule?"
          description={`"${targetPurge?.title}" and all memories inside it will be erased forever. This cannot be undone.`}
          confirmLabel="Delete Forever"
          destructive
        />
      </main>
    </div>
  );
}
