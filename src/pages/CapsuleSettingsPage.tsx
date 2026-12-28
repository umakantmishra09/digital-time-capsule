import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Lock, Save, Trash2, Upload } from 'lucide-react';
import { THEME_PRESETS } from '@/lib/constants';
import { compressImage, formatIST } from '@/lib/utils';
import { capsuleService } from '@/services/capsuleService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Capsule, ThemePresetId } from '@/types';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { CapsuleCover } from '@/components/brand/CapsuleVisual';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Feedback';

export function CapsuleSettingsPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [ownerName, setOwnerName] = useState('');
  const [title, setTitle] = useState('');
  const [themePreset, setThemePreset] = useState<ThemePresetId>('midnight_gold');
  const [invitationMessage, setInvitationMessage] = useState('');
  const [allowPostReveal, setAllowPostReveal] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth', { replace: true });
      return;
    }
    if (!user || !id) return;
    capsuleService
      .getOwnerCapsule(user.id, id)
      .then((cap) => {
        if (!cap) {
          navigate('/dashboard');
          return;
        }
        setCapsule(cap);
        setOwnerName(cap.ownerName);
        setTitle(cap.title);
        setThemePreset(cap.themePreset);
        setInvitationMessage(cap.invitationMessage);
        setAllowPostReveal(cap.allowPostRevealContributions);
        setCoverPreview(cap.coverUrl);
      })
      .catch(() => navigate('/dashboard'));
  }, [user, authLoading, id, navigate]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !capsule) return;
    setSaving(true);
    try {
      const updated = await capsuleService.updateCapsule(user.id, capsule.id, {
        ownerName,
        title,
        themePreset,
        invitationMessage,
        coverFile,
        allowPostRevealContributions: capsule.status === 'unlocked' ? allowPostReveal : false,
      });
      setCapsule(updated);
      setCoverFile(null);
      toast('Settings saved', { kind: 'success' });
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to save', { kind: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !capsule) return;
    setDeleting(true);
    try {
      await capsuleService.softDeleteCapsule(user.id, capsule.id);
      toast('Moved to Recovery Bin', {
        description: 'You can restore this capsule anytime within 30 days.',
        kind: 'info',
      });
      navigate('/settings/recovery');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not delete capsule', { kind: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  if (!capsule) {
    return (
      <div className="min-h-screen surface-paper">
        <SiteHeader tone="light" />
        <div className="mx-auto max-w-4xl px-4 py-12">
          <Skeleton className="h-96" />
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
          to={`/capsules/${capsule.id}`}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#806B52] hover:text-[#2A231B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {capsule.title}
        </Link>

        <h1 className="font-serif-display text-3xl sm:text-4xl">Capsule Settings</h1>

        <form onSubmit={handleSave} className="surface-letter mt-8 space-y-6 rounded-[2rem] border border-[#806B52]/18 p-6 sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-[#806B52]">
                Owner Name
              </label>
              <input
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full rounded-xl border border-[#806B52]/24 bg-[#F5F0E6]/65 px-4 py-3 text-sm focus:border-[#C9A66B] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-[#806B52]">
                Capsule Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-[#806B52]/24 bg-[#F5F0E6]/65 px-4 py-3 text-sm focus:border-[#C9A66B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs uppercase tracking-[0.14em] text-[#806B52]">
              Cover Image
            </label>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <CapsuleCover
                themePreset={themePreset}
                coverUrl={coverPreview}
                title={title}
                className="h-28 w-44 shrink-0"
              />
              <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[#806B52]/30 bg-white px-4 text-xs font-medium text-[#2A231B] hover:border-[#C9A66B]">
                <Upload className="h-3.5 w-3.5 text-[#806B52]" />
                Replace Cover Photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const comp = await compressImage(f, 1600, 0.85);
                    setCoverFile(comp);
                    setCoverPreview(URL.createObjectURL(comp));
                  }}
                />
              </label>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs uppercase tracking-[0.14em] text-[#806B52]">
              Theme Preset
            </label>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {THEME_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setThemePreset(p.id)}
                  className={`rounded-xl border p-2 text-left transition ${
                    themePreset === p.id
                      ? 'border-[#C9A66B] ring-2 ring-[#C9A66B]/30'
                      : 'border-[#806B52]/18'
                  }`}
                >
                  <div className="h-10 rounded-lg" style={{ background: p.gradient }} />
                  <p className="mt-1.5 flex items-center justify-between text-[11px] font-medium">
                    <span className="truncate">{p.name}</span>
                    {themePreset === p.id && <Check className="h-3 w-3 text-[#C9A66B]" />}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-[#806B52]">
              Invitation Message
            </label>
            <textarea
              rows={5}
              value={invitationMessage}
              onChange={(e) => setInvitationMessage(e.target.value)}
              className="w-full rounded-xl border border-[#806B52]/24 bg-[#F5F0E6]/65 p-4 font-editorial text-lg leading-relaxed focus:border-[#C9A66B] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Schedule Lock Notice */}
          <div className="rounded-2xl border border-[#806B52]/16 bg-[#E9DFCD]/45 p-4 text-xs text-[#5C4F40]">
            <div className="flex items-start gap-2.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#806B52]" />
              <div>
                <p className="font-medium text-[#2A231B]">Reveal Schedule (Locked)</p>
                <p className="mt-1">
                  Collection Deadline: {formatIST(capsule.sealAt)} · Unlock: {formatIST(capsule.revealAt)}.
                  Manual early sealing and early opening are enforced off at the database level.
                </p>
              </div>
            </div>
          </div>

          {/* Post-reveal toggle */}
          {capsule.status === 'unlocked' && (
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[#C9A66B]/30 bg-[#C9A66B]/10 p-4">
              <div>
                <p className="text-sm font-medium text-[#2A231B]">Allow post-reveal contributions</p>
                <p className="text-xs text-[#5C4F40]">
                  Let loved ones keep adding memories to your living archive.
                </p>
              </div>
              <input
                type="checkbox"
                checked={allowPostReveal}
                onChange={(e) => setAllowPostReveal(e.target.checked)}
                className="h-5 w-5 accent-[#C9A66B]"
              />
            </label>
          )}

          <div className="flex justify-end">
            <Button type="submit" variant="midnight" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>

        {/* Danger Zone */}
        <section className="mt-8 rounded-[2rem] border border-red-300/60 bg-red-50/60 p-6 sm:p-8">
          <h2 className="font-serif-display text-xl text-red-900">Delete &amp; Recovery</h2>
          <p className="mt-1.5 text-sm text-red-800/80">
            Deleting moves this capsule to your Recovery Bin for 30 days so you can restore it if you change your mind.
          </p>
          <Button
            type="button"
            variant="danger"
            size="sm"
            className="mt-5"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 className="h-4 w-4" />
            Move to Recovery Bin
          </Button>
        </section>

        <ConfirmDialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          onConfirm={handleDelete}
          title="Move capsule to Recovery Bin?"
          description={`"${capsule.title}" and its invitation link will be paused. You have 30 days to restore it before permanent removal.`}
          confirmLabel="Move to Recovery"
          destructive
          loading={deleting}
        />
      </main>
    </div>
  );
}
