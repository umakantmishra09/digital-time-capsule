import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Heart } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { capsuleService } from '@/services/capsuleService';
import type { Capsule, RevealedMemory } from '@/types';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { MemoryCardView } from '@/components/MemoryCardView';
import { Button } from '@/components/ui/Button';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';

export function FavoritesPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [favorites, setFavorites] = useState<RevealedMemory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth', { replace: true });
      return;
    }
    if (!user || !id) return;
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
        setFavorites(mems.filter((m) => m.isFavorite));
      })
      .catch(() => navigate(`/capsules/${id}/waiting`))
      .finally(() => setLoading(false));
  }, [user, authLoading, id, navigate]);

  return (
    <div className="min-h-screen surface-paper text-[#2A231B]">
      <SandboxBanner />
      <SiteHeader tone="light" />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to={id ? `/capsules/${id}/archive` : '/dashboard'}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#806B52] hover:text-[#2A231B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Archive
        </Link>

        <h1 className="font-serif-display text-3xl sm:text-5xl">Treasured Favorites</h1>
        <p className="mt-2 text-sm text-[#5C4F40]">
          {capsule ? `The moments you held closest inside "${capsule.title}".` : ''}
        </p>

        <div className="mt-8 space-y-6">
          {loading ? (
            <Skeleton className="h-64" />
          ) : favorites.length === 0 ? (
            <EmptyState
              icon={<Heart className="h-6 w-6" />}
              title="No favorites saved yet"
              description="Tap the heart on any memory inside your archive to gather the ones you want to return to on quiet days."
              action={
                <Button
                  variant="midnight"
                  onClick={() => navigate(`/capsules/${id}/archive`)}
                >
                  Browse Archive
                </Button>
              }
            />
          ) : (
            favorites.map((mem) => (
              <MemoryCardView
                key={mem.id}
                memory={mem}
                showFavorite
                showDownloads
                onToggleFavorite={async () => {
                  if (!user || !capsule) return;
                  await capsuleService.toggleFavorite(user.id, capsule.id, mem.id, true);
                  setFavorites((prev) => prev.filter((x) => x.id !== mem.id));
                  toast('Removed from Favorites', { kind: 'info' });
                }}
              />
            ))
          )}
        </div>
      </main>
    </div>
  );
}
