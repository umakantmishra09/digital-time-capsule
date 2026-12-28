import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { capsuleService } from '@/services/capsuleService';
import type { Capsule, RevealedMemory } from '@/types';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { MemoryCardView } from '@/components/MemoryCardView';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Feedback';

export function MemoryDetailPage() {
  const { id, memoryId } = useParams<{ id: string; memoryId: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [memories, setMemories] = useState<RevealedMemory[]>([]);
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
        setMemories(mems);
      })
      .catch(() => navigate(`/capsules/${id}/waiting`))
      .finally(() => setLoading(false));
  }, [user, authLoading, id, navigate]);

  const idx = memories.findIndex((m) => m.id === memoryId);
  const memory = idx >= 0 ? memories[idx] : undefined;

  if (loading || !capsule || !memory) {
    return (
      <div className="min-h-screen surface-paper">
        <SiteHeader tone="light" />
        <div className="mx-auto max-w-3xl px-4 py-12">
          <Skeleton className="h-[480px]" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen surface-paper text-[#2A231B]">
      <SandboxBanner />
      <SiteHeader tone="light" />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to={`/capsules/${capsule.id}/archive`}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#806B52] hover:text-[#2A231B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {capsule.title} Archive
        </Link>

        <MemoryCardView
          memory={memory}
          showFavorite
          showDownloads
          onToggleFavorite={async () => {
            if (!user) return;
            const next = await capsuleService.toggleFavorite(
              user.id,
              capsule.id,
              memory.id,
              memory.isFavorite
            );
            setMemories((prev) =>
              prev.map((m) => (m.id === memory.id ? { ...m, isFavorite: next } : m))
            );
            toast(next ? 'Saved to Favorites' : 'Removed from Favorites', { kind: 'success' });
          }}
        />

        <div className="mt-8 flex items-center justify-between">
          <Button
            variant="outlineDark"
            size="sm"
            disabled={idx <= 0}
            onClick={() => navigate(`/capsules/${capsule.id}/archive/${memories[idx - 1].id}`)}
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>
          <span className="text-xs text-[#806B52]">
            {idx + 1} / {memories.length}
          </span>
          <Button
            variant="outlineDark"
            size="sm"
            disabled={idx >= memories.length - 1}
            onClick={() => navigate(`/capsules/${capsule.id}/archive/${memories[idx + 1].id}`)}
          >
            Next
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </main>
    </div>
  );
}
