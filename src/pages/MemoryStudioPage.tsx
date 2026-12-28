import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Edit3,
  Eye,
  Film,
  Lock,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  MEMORY_CATEGORIES,
  MEMORY_TYPES,
  MEMORY_TYPE_MAP,
  UPLOAD_LIMITS,
} from '@/lib/constants';
import {
  compressImage,
  copyToClipboard,
  formatBytes,
  formatDuration,
  formatIST,
  generateId,
  cn,
} from '@/lib/utils';
import { capsuleService } from '@/services/capsuleService';
import { useToast } from '@/context/ToastContext';
import type {
  ContributorSessionPayload,
  MemoryCategory,
  MemoryMediaItem,
  MemoryRecord,
  MemoryType,
} from '@/types';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { MemoryTypeIcon } from '@/components/MemoryIcon';
import { MemoryCardView } from '@/components/MemoryCardView';
import { VoiceRecorder } from '@/components/media/VoiceRecorder';
import { AudioPlayer } from '@/components/media/AudioPlayer';
import {
  ConfettiBurst,
  DoodleHeart,
  DoodleSparkle,
  PostageStamp,
  StickerBadge,
  WashiTape,
} from '@/components/brand/ScrapbookElements';
import { Button } from '@/components/ui/Button';
import { Eyebrow } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Feedback';
import { ConfirmDialog } from '@/components/ui/Modal';

type DraftMedia = MemoryMediaItem & { file?: File | Blob };

type StudioView = 'select' | 'editor' | 'preview' | 'thankyou';

export function MemoryStudioPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [session, setSession] = useState<ContributorSessionPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [view, setView] = useState<StudioView>('select');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [memoryType, setMemoryType] = useState<MemoryType>('written');
  const [category, setCategory] = useState<MemoryCategory>('Memories');
  const [title, setTitle] = useState('');
  const [promptUsed, setPromptUsed] = useState('');
  const [body, setBody] = useState('');
  const [punchline, setPunchline] = useState('');
  const [promiseDate, setPromiseDate] = useState('');
  const [memoryDate, setMemoryDate] = useState('');
  const [media, setMedia] = useState<DraftMedia[]>([]);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MemoryRecord | null>(null);

  const loadSession = async () => {
    if (!token) return;
    setLoading(true);
    setLoadError(null);
    try {
      const s = await capsuleService.getContributorSession(token);
      setSession(s);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Continuation link is invalid.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const startNewMemory = (type: MemoryType) => {
    setEditingId(undefined);
    setMemoryType(type);
    setCategory(
      type === 'inside_joke'
        ? 'Funny moments'
        : type === 'promise'
        ? 'Future'
        : 'Memories'
    );
    setTitle('');
    setPromptUsed('');
    setBody('');
    setPunchline('');
    setPromiseDate('');
    setMemoryDate('');
    setMedia([]);
    setEditorError(null);
    setView('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openExistingMemory = (mem: MemoryRecord) => {
    setEditingId(mem.id);
    setMemoryType(mem.memoryType);
    setCategory(mem.category);
    setTitle(mem.title);
    setPromptUsed(mem.promptUsed ?? '');
    setBody(mem.body);
    setPunchline(mem.punchline ?? '');
    setPromiseDate(mem.promiseDate ?? '');
    setMemoryDate(mem.memoryDate ?? '');
    setMedia(mem.media);
    setEditorError(null);
    setView('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePhotoUpload = async (fileList: FileList | null) => {
    if (!fileList) return;
    setEditorError(null);
    const existingPhotos = media.filter((m) => m.mediaType === 'photo');
    const remaining = UPLOAD_LIMITS.maxPhotosPerMemory - existingPhotos.length;
    if (remaining <= 0) {
      setEditorError(`Maximum ${UPLOAD_LIMITS.maxPhotosPerMemory} photographs allowed per memory.`);
      return;
    }
    const files = Array.from(fileList).slice(0, remaining);
    setUploading(true);
    setUploadProgress(15);
    try {
      const additions: DraftMedia[] = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        if (!f.type.startsWith('image/')) {
          throw new Error(`"${f.name}" is not a supported image format.`);
        }
        const compressed = await compressImage(f, 1800, 0.84);
        if (compressed.size > UPLOAD_LIMITS.maxPhotoBytes) {
          throw new Error(`"${f.name}" exceeds ${formatBytes(UPLOAD_LIMITS.maxPhotoBytes)}.`);
        }
        additions.push({
          id: generateId('med'),
          mediaType: 'photo',
          fileName: compressed.name,
          mimeType: compressed.type,
          sizeBytes: compressed.size,
          caption: '',
          displayOrder: existingPhotos.length + additions.length,
          url: URL.createObjectURL(compressed),
          file: compressed,
        });
        setUploadProgress(Math.round(((i + 1) / files.length) * 100));
      }
      setMedia((prev) => [...prev, ...additions]);
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 500);
    }
  };

  const handleVideoUpload = async (file?: File) => {
    if (!file) return;
    setEditorError(null);
    if (!file.type.startsWith('video/')) {
      setEditorError('Please upload a valid video file (MP4, WebM, or MOV).');
      return;
    }
    if (file.size > UPLOAD_LIMITS.maxVideoBytes) {
      setEditorError(`Video must be under ${formatBytes(UPLOAD_LIMITS.maxVideoBytes)}.`);
      return;
    }
    const url = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = url;
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > UPLOAD_LIMITS.maxVideoSeconds + 2) {
        URL.revokeObjectURL(url);
        setEditorError('Video memories must be 60 seconds or shorter.');
        return;
      }
      setMedia([
        {
          id: generateId('med'),
          mediaType: 'video',
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          durationSeconds: Math.round(probe.duration || 0),
          caption: '',
          displayOrder: 0,
          url,
          file,
        },
      ]);
    };
    probe.onerror = () => {
      setMedia([
        {
          id: generateId('med'),
          mediaType: 'video',
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          durationSeconds: null,
          caption: '',
          displayOrder: 0,
          url,
          file,
        },
      ]);
    };
  };

  const moveMedia = (idx: number, dir: -1 | 1) => {
    setMedia((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy.map((m, i) => ({ ...m, displayOrder: i }));
    });
  };

  const validateForSubmit = (): string | null => {
    if (memoryType === 'photo') {
      const photos = media.filter((m) => m.mediaType === 'photo');
      if (photos.length === 0) return 'Add at least one photograph before continuing.';
      if (photos.some((p) => !p.caption || !p.caption.trim())) {
        return 'Every photograph requires a short caption.';
      }
    }
    if (memoryType === 'voice' && !media.some((m) => m.mediaType === 'audio')) {
      return 'Record or upload a voice message before continuing.';
    }
    if (memoryType === 'video' && !media.some((m) => m.mediaType === 'video')) {
      return 'Upload a short video clip (max 60s) before continuing.';
    }
    if (
      (memoryType === 'written' || memoryType === 'promise' || memoryType === 'inside_joke') &&
      !body.trim()
    ) {
      return 'Write a few words before submitting your memory.';
    }
    return null;
  };

  const persistMemory = async (status: 'draft' | 'submitted') => {
    if (!token) return;
    setEditorError(null);
    if (status === 'submitted') {
      const err = validateForSubmit();
      if (err) {
        setEditorError(err);
        setView('editor');
        return;
      }
    }
    setSaving(true);
    try {
      await capsuleService.saveMemory(
        token,
        {
          id: editingId,
          memoryType,
          category,
          title: title.trim() || MEMORY_TYPE_MAP[memoryType].label,
          promptUsed: promptUsed || null,
          body,
          punchline: punchline || null,
          promiseDate: promiseDate || null,
          memoryDate: memoryDate || null,
          status,
          media,
        },
        status
      );
      await loadSession();
      if (status === 'draft') {
        toast('Draft saved quietly', {
          description: 'Return anytime using your private continuation link.',
          kind: 'info',
        });
        setView('select');
      } else {
        setView('thankyou');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Failed to save memory.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen surface-paper p-6">
        <div className="mx-auto max-w-4xl space-y-6 pt-12">
          <Skeleton className="h-28" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (loadError || !session) {
    return (
      <div className="min-h-screen surface-midnight flex flex-col items-center justify-center px-4 text-center text-[#F5F0E6]">
        <Lock className="mb-4 h-10 w-10 text-[#C9A66B]" />
        <h1 className="font-serif-display text-3xl">We couldn’t open this draft</h1>
        <p className="mt-2 max-w-md text-sm text-[#F5F0E6]/70">
          {loadError || 'This continuation link is invalid or expired.'}
        </p>
        <Button variant="gold" className="mt-6" onClick={() => navigate('/')}>
          Return Home
        </Button>
      </div>
    );
  }

  const continuationUrl = `${window.location.origin}/continue/${session.continuationToken}`;
  const usedCount = session.memories.length;
  const maxCount = session.capsule.maxMemoriesPerContributor;
  const remainingSlots = Math.max(0, maxCount - usedCount);
  const typeMeta = MEMORY_TYPE_MAP[memoryType];

  const previewRecord: MemoryRecord = {
    id: editingId || 'preview',
    capsuleId: session.capsule.id,
    contributorId: session.contributor.id,
    memoryType,
    category,
    title: title.trim() || typeMeta.label,
    promptUsed: promptUsed || null,
    body,
    punchline: punchline || null,
    promiseDate: promiseDate || null,
    memoryDate: memoryDate || null,
    status: 'draft',
    isPostReveal: false,
    media,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return (
    <div className="min-h-screen surface-paper text-[#2A231B]">
      <SandboxBanner />

      {/* Studio Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#806B52]/14 bg-[#F5F0E6]/90 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <button
            type="button"
            onClick={() => {
              if (view === 'editor' || view === 'preview') setView('select');
              else navigate(`/invite/${session.capsule.inviteSlug}`);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#806B52] hover:text-[#2A231B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {view === 'select' || view === 'thankyou' ? 'Invitation' : 'All Memories'}
          </button>

          <div className="text-center">
            <p className="font-serif-display text-sm sm:text-base">{session.capsule.title}</p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#806B52]">
              {usedCount} of {maxCount} memories used
            </p>
          </div>

          <button
            type="button"
            onClick={async () => {
              if (await copyToClipboard(continuationUrl)) {
                toast('Private continuation link copied', {
                  description: 'Save it to edit or resume before sealing.',
                  kind: 'success',
                });
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#806B52]/25 px-3 py-1.5 text-[11px] font-medium text-[#5C4F40] hover:border-[#C9A66B]"
          >
            <Copy className="h-3 w-3" />
            <span className="hidden sm:inline">Save Link</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
        {!session.canEdit && (
          <div className="mb-8 flex items-start gap-3 rounded-2xl border border-[#806B52]/25 bg-[#101522] p-5 text-sm text-[#F5F0E6]">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#C9A66B]" />
            <div>
              <p className="font-medium">This capsule is now sealed</p>
              <p className="mt-1 text-xs text-[#F5F0E6]/72">
                Your submitted memories are tucked safely inside until {formatIST(session.capsule.revealAt)}. Edits and deletions are closed.
              </p>
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* 1. TYPE SELECTION & CONTRIBUTOR DASHBOARD */}
          {view === 'select' && (
            <motion.div
              key="view-select"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="space-y-12"
            >
              <div className="relative max-w-2xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Eyebrow className="text-[#D96B4F]">Memory Creation Studio</Eyebrow>
                  <StickerBadge tone="gold" rotate="-rotate-2">
                    All 6 types unlocked!
                  </StickerBadge>
                </div>
                <h1 className="mt-3 font-serif-display text-3xl font-normal leading-tight sm:text-5xl">
                  Hi {session.contributor.realName.split(' ')[0]}, pick your{' '}
                  <span className="italic text-[#D96B4F]">brand of nostalgia.</span>
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-[#5F4E40]">
                  Signed publicly as{' '}
                  <strong className="font-semibold text-[#2A211B]">
                    {session.contributor.displayMode === 'anonymous'
                      ? 'Anonymous (ooh, mysterious!)'
                      : session.contributor.realName}
                  </strong>
                  . You get <strong>{maxCount} memory slots</strong> — one for every single type including <strong>Inside Joke</strong> ({remainingSlots} left!).
                </p>
                <p className="mt-1.5 font-hand text-xl text-[#7D4E7B]">
                  “Psst… cheesy + slightly embarrassing = instant heirloom.”
                </p>
              </div>

              {/* 6 Joyful Tactile Scrapbook Memory Type Cards */}
              {session.canEdit && remainingSlots > 0 && (
                <section>
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {MEMORY_TYPES.map((type, idx) => {
                      const alreadyMadeCount = session.memories.filter((m) => m.memoryType === type.id).length;
                      return (
                        <motion.button
                          key={type.id}
                          type="button"
                          initial={{ opacity: 0, y: 18 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          onClick={() => startNewMemory(type.id)}
                          style={{
                            backgroundColor: type.softBg,
                            borderColor: type.borderHex,
                          }}
                          className={cn(
                            'group relative flex flex-col items-start rounded-[1.85rem] border-2 p-6 pt-8 text-left shadow-[0_14px_30px_-18px_rgba(42,33,27,0.28)] transition-all duration-300 hover:-translate-y-1.5 hover:rotate-0 hover:shadow-[0_24px_46px_-18px_rgba(42,33,27,0.34)]',
                            type.tiltClass
                          )}
                        >
                          {/* Translucent washi tape */}
                          <WashiTape
                            color={type.tapeColor}
                            className="absolute -top-2.5 left-1/2 -translate-x-1/2"
                          />

                          {/* Corner sticker */}
                          <StickerBadge
                            tone={type.tapeColor}
                            rotate={idx % 2 === 0 ? 'rotate-3' : '-rotate-3'}
                            className="absolute -right-2 top-4 text-[9px]"
                          >
                            {type.sticker}
                          </StickerBadge>

                          <span
                            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFFCF6] shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                            style={{ color: type.accentHex }}
                          >
                            <MemoryTypeIcon type={type.id} className="h-6 w-6" />
                          </span>

                          <div className="mt-5 flex w-full items-baseline justify-between gap-2">
                            <h2 className="font-serif-display text-2xl font-medium text-[#2A211B]">
                              {type.label}
                            </h2>
                            {alreadyMadeCount > 0 && (
                              <span className="shrink-0 rounded-full bg-[#FFFCF6] px-2 py-0.5 text-[10px] font-bold text-[#5E937B] shadow-sm">
                                {alreadyMadeCount} added ✓
                              </span>
                            )}
                          </div>

                          <p
                            className="mt-1 font-editorial text-base italic font-medium"
                            style={{ color: type.accentHex }}
                          >
                            {type.tagline}
                          </p>
                          <p className="mt-2.5 text-xs leading-relaxed text-[#5F4E40]">
                            {type.description}
                          </p>
                          <p className="mt-3 rounded-xl bg-[#FFFCF6]/75 px-3 py-1.5 font-hand text-base leading-snug text-[#5F4E40]">
                            “{type.wittyNote}”
                          </p>

                          <span
                            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#FFFCF6] px-3.5 py-1.5 text-xs font-semibold shadow-sm transition-transform group-hover:translate-x-0.5"
                            style={{ color: type.accentHex }}
                          >
                            Craft this memory
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Existing drafts & submissions */}
              {session.memories.length > 0 && (
                <section>
                  <h2 className="font-serif-display text-2xl">
                    Your Memories ({session.memories.length}/{maxCount})
                  </h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {session.memories.map((mem) => {
                      const mMeta = MEMORY_TYPE_MAP[mem.memoryType];
                      return (
                        <div
                          key={mem.id}
                          className="surface-letter flex flex-col justify-between rounded-2xl border border-[#806B52]/18 p-5"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#806B52]">
                                <MemoryTypeIcon type={mem.memoryType} className="h-3.5 w-3.5" />
                                {mMeta.shortLabel}
                              </span>
                              <span
                                className={cn(
                                  'rounded-full px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider',
                                  mem.status === 'submitted'
                                    ? 'bg-[#6A836B]/18 text-[#3F5340]'
                                    : 'bg-[#C9A66B]/22 text-[#6B4F1F]'
                                )}
                              >
                                {mem.status === 'submitted' ? 'Submitted' : 'Draft'}
                              </span>
                            </div>
                            <h3 className="mt-2 font-serif-display text-xl text-[#2A231B]">
                              {mem.title || mMeta.label}
                            </h3>
                            <p className="mt-1 line-clamp-2 text-xs text-[#5C4F40]">
                              {mem.body || `${mem.media.length} attachment(s)`}
                            </p>
                          </div>

                          {session.canEdit && (
                            <div className="mt-4 flex items-center gap-2 border-t border-[#806B52]/12 pt-3">
                              <Button
                                variant="outlineDark"
                                size="sm"
                                onClick={() => openExistingMemory(mem)}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                {mem.status === 'draft' ? 'Continue Draft' : 'Edit'}
                              </Button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(mem)}
                                className="ml-auto rounded-full p-2 text-[#806B52] hover:bg-red-50 hover:text-red-700"
                                aria-label="Delete memory"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Private Continuation Link Reminder */}
              <section className="rounded-3xl border border-[#C9A66B]/30 bg-[#101522] p-6 text-[#F5F0E6] sm:p-7">
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#C9A66B]">
                  Your Private Continuation Link
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#F5F0E6]/72">
                  Bookmark or copy this link to return later, finish drafts, or edit submissions before {formatIST(session.capsule.sealAt)}.
                </p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <input
                    readOnly
                    value={continuationUrl}
                    className="flex-1 rounded-xl border border-[#F5F0E6]/14 bg-[#171E2D] px-4 py-2.5 text-xs text-[#F5F0E6]/85"
                  />
                  <Button
                    variant="gold"
                    size="sm"
                    onClick={async () => {
                      if (await copyToClipboard(continuationUrl)) {
                        setCopiedLink(true);
                        toast('Continuation link copied', { kind: 'success' });
                        setTimeout(() => setCopiedLink(false), 2000);
                      }
                    }}
                  >
                    {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedLink ? 'Copied' : 'Copy Link'}
                  </Button>
                </div>
              </section>
            </motion.div>
          )}

          {/* 2. MEMORY EDITOR */}
          {view === 'editor' && (
            <motion.div
              key="view-editor"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="mx-auto max-w-3xl space-y-6"
            >
              {/* 2. MEMORY EDITOR header tint */}
              <div
                className="relative flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 p-5"
                style={{ backgroundColor: typeMeta.softBg, borderColor: typeMeta.borderHex }}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFFCF6] shadow-sm"
                    style={{ color: typeMeta.accentHex }}
                  >
                    <MemoryTypeIcon type={memoryType} className="h-6 w-6" />
                  </span>
                  <div>
                    <h1 className="font-serif-display text-2xl font-normal text-[#2A211B] sm:text-3xl">
                      {typeMeta.label}
                    </h1>
                    <p
                      className="font-editorial text-base italic font-medium"
                      style={{ color: typeMeta.accentHex }}
                    >
                      {typeMeta.tagline}
                    </p>
                  </div>
                </div>
                <StickerBadge tone={typeMeta.tapeColor} rotate="rotate-2">
                  {typeMeta.sticker}
                </StickerBadge>
              </div>

              {/* Guided Prompts */}
              <div className="rounded-3xl border border-[#806B52]/16 bg-[#E9DFCD]/45 p-5">
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#806B52]">
                  Optional Guided Prompts — tap one if it sparks something
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {typeMeta.prompts.map((p) => (
                    <button
                      key={p.text}
                      type="button"
                      onClick={() => setPromptUsed(promptUsed === p.text ? '' : p.text)}
                      className={cn(
                        'rounded-full border px-3.5 py-1.5 text-left text-xs transition',
                        promptUsed === p.text
                          ? 'border-[#101522] bg-[#101522] text-[#F5F0E6]'
                          : 'border-[#806B52]/22 bg-white/80 text-[#2A231B] hover:border-[#C9A66B]'
                      )}
                    >
                      {p.text}
                    </button>
                  ))}
                </div>
              </div>

              <div className="surface-letter space-y-6 rounded-[2rem] border border-[#806B52]/18 p-6 sm:p-9">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#806B52]">
                      Title <span className="opacity-60">(optional)</span>
                    </label>
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Give this memory a gentle title"
                      className="w-full rounded-xl border border-[#806B52]/24 bg-[#F5F0E6]/60 px-4 py-3 text-sm focus:border-[#C9A66B] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#806B52]">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as MemoryCategory)}
                      className="w-full rounded-xl border border-[#806B52]/24 bg-[#F5F0E6]/60 px-4 py-3 text-sm focus:border-[#C9A66B] focus:bg-white focus:outline-none"
                    >
                      {MEMORY_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* PHOTO ATTACHMENT STUDIO */}
                {memoryType === 'photo' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium uppercase tracking-[0.14em] text-[#806B52]">
                        Photographs ({media.filter((m) => m.mediaType === 'photo').length} / 10)
                      </label>
                      <span className="text-[11px] text-[#806B52]">Caption required on every photo</span>
                    </div>

                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#806B52]/35 bg-[#F5F0E6]/65 px-4 py-8 text-center transition hover:border-[#C9A66B] hover:bg-[#E9DFCD]/35">
                      <Upload className="mb-2 h-6 w-6 text-[#806B52]" />
                      <span className="text-sm font-medium">Add photographs from your device</span>
                      <span className="mt-1 text-xs text-[#806B52]">
                        JPG, PNG, WebP · up to 10 photos · automatically compressed
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          void handlePhotoUpload(e.target.files);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>

                    {uploading && uploadProgress > 0 && (
                      <div className="h-1.5 overflow-hidden rounded-full bg-[#E9DFCD]">
                        <div
                          className="h-full rounded-full bg-[#C9A66B] transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    )}

                    <div className="space-y-4">
                      {media.map((photo, idx) => (
                        <div
                          key={photo.id}
                          className="flex flex-col gap-4 rounded-2xl border border-[#806B52]/18 bg-[#F5F0E6]/60 p-4 sm:flex-row"
                        >
                          <img
                            src={photo.url}
                            alt=""
                            className="h-28 w-full shrink-0 rounded-xl object-cover sm:w-36"
                          />
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center justify-between text-[11px] text-[#806B52]">
                              <span>
                                Photo {idx + 1} · {formatBytes(photo.sizeBytes)}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveMedia(idx, -1)}
                                  className="rounded border border-[#806B52]/20 px-2 py-0.5 hover:bg-white disabled:opacity-30"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === media.length - 1}
                                  onClick={() => moveMedia(idx, 1)}
                                  className="rounded border border-[#806B52]/20 px-2 py-0.5 hover:bg-white disabled:opacity-30"
                                >
                                  ↓
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMedia((prev) => prev.filter((x) => x.id !== photo.id))
                                  }
                                  className="ml-1 rounded p-1 text-red-700 hover:bg-red-50"
                                  aria-label="Remove photo"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            <input
                              value={photo.caption ?? ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMedia((prev) =>
                                  prev.map((x) => (x.id === photo.id ? { ...x, caption: val } : x))
                                );
                              }}
                              placeholder="Required caption: what makes this frame unforgettable?"
                              className="w-full rounded-xl border border-[#806B52]/25 bg-white px-3.5 py-2 text-sm focus:border-[#C9A66B] focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* VOICE RECORDER */}
                {memoryType === 'voice' && (
                  <div className="space-y-4">
                    <VoiceRecorder
                      onRecorded={(file, durationSeconds, previewUrl) => {
                        setMedia([
                          {
                            id: generateId('med'),
                            mediaType: 'audio',
                            fileName: file.name,
                            mimeType: file.type || 'audio/webm',
                            sizeBytes: file.size,
                            durationSeconds,
                            caption: '',
                            displayOrder: 0,
                            url: previewUrl,
                            file,
                          },
                        ]);
                        toast('Voice clip captured', { kind: 'success' });
                      }}
                    />
                    {media
                      .filter((m) => m.mediaType === 'audio' && m.url)
                      .map((clip) => (
                        <div key={clip.id} className="space-y-2">
                          <AudioPlayer src={clip.url!} durationHint={clip.durationSeconds} />
                          <button
                            type="button"
                            onClick={() => setMedia([])}
                            className="text-xs text-red-700 underline"
                          >
                            Remove &amp; record again
                          </button>
                        </div>
                      ))}
                  </div>
                )}

                {/* VIDEO UPLOAD */}
                {memoryType === 'video' && (
                  <div className="space-y-4">
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#806B52]/35 bg-[#F5F0E6]/65 px-4 py-8 text-center transition hover:border-[#C9A66B]">
                      <Film className="mb-2 h-6 w-6 text-[#806B52]" />
                      <span className="text-sm font-medium">Upload a short video memory</span>
                      <span className="mt-1 text-xs text-[#806B52]">
                        Maximum 60 seconds · MP4, WebM, or MOV · up to {formatBytes(UPLOAD_LIMITS.maxVideoBytes)}
                      </span>
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => {
                          void handleVideoUpload(e.target.files?.[0]);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                    {media
                      .filter((m) => m.mediaType === 'video' && m.url)
                      .map((clip) => (
                        <div key={clip.id} className="space-y-2">
                          <div className="overflow-hidden rounded-2xl bg-black">
                            <video src={clip.url} controls preload="metadata" className="max-h-96 w-full" />
                          </div>
                          <div className="flex items-center justify-between text-xs text-[#806B52]">
                            <span>
                              {clip.fileName} · {formatDuration(clip.durationSeconds)} · {formatBytes(clip.sizeBytes)}
                            </span>
                            <button
                              type="button"
                              onClick={() => setMedia([])}
                              className="text-red-700 underline"
                            >
                              Remove video
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                {/* Body text */}
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#806B52]">
                    {memoryType === 'photo' || memoryType === 'voice' || memoryType === 'video'
                      ? 'Companion Note (optional)'
                      : memoryType === 'promise'
                      ? 'Your Promise'
                      : memoryType === 'inside_joke'
                      ? 'The Joke or Cue'
                      : 'Your Message'}
                  </label>
                  <textarea
                    rows={memoryType === 'written' ? 9 : 5}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder={
                      promptUsed ||
                      'Write freely — like a letter tucked into an envelope meant to be discovered at midnight.'
                    }
                    className="w-full rounded-2xl border border-[#806B52]/24 bg-[#F5F0E6]/55 p-4 font-editorial text-xl leading-relaxed text-[#2A231B] focus:border-[#C9A66B] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Extra contextual fields */}
                {memoryType === 'inside_joke' && (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#806B52]">
                      The Backstory / Punchline (optional)
                    </label>
                    <textarea
                      rows={3}
                      value={punchline}
                      onChange={(e) => setPunchline(e.target.value)}
                      placeholder="Explain the chaos so you both never forget how it started..."
                      className="w-full rounded-xl border border-[#806B52]/24 bg-[#F5F0E6]/55 p-3.5 text-sm focus:border-[#C9A66B] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                {memoryType === 'promise' && (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#806B52]">
                      When should you revisit this promise? (optional)
                    </label>
                    <input
                      value={promiseDate}
                      onChange={(e) => setPromiseDate(e.target.value)}
                      placeholder="e.g., December 2031, Next monsoon, Someday in Kyoto"
                      className="w-full rounded-xl border border-[#806B52]/24 bg-[#F5F0E6]/55 px-4 py-3 text-sm focus:border-[#C9A66B] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#806B52]">
                    Date of this memory (optional)
                  </label>
                  <input
                    type="date"
                    value={memoryDate}
                    onChange={(e) => setMemoryDate(e.target.value)}
                    className="rounded-xl border border-[#806B52]/24 bg-[#F5F0E6]/55 px-4 py-2.5 text-sm focus:border-[#C9A66B] focus:bg-white focus:outline-none"
                  />
                </div>

                {editorError && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{editorError}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#806B52]/14 pt-6">
                  <Button
                    type="button"
                    variant="outlineDark"
                    onClick={() => void persistMemory('draft')}
                    disabled={saving}
                  >
                    Save Draft
                  </Button>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      type="button"
                      variant="outlineDark"
                      onClick={() => {
                        const err = validateForSubmit();
                        if (err) {
                          setEditorError(err);
                          return;
                        }
                        setEditorError(null);
                        setView('preview');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      <Eye className="h-4 w-4" />
                      Preview
                    </Button>
                    <Button
                      type="button"
                      variant="midnight"
                      onClick={() => void persistMemory('submitted')}
                      disabled={saving}
                    >
                      <Send className="h-4 w-4" />
                      {saving ? 'Sealing...' : 'Submit Memory'}
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* 3. PREVIEW */}
          {view === 'preview' && (
            <motion.div
              key="view-preview"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="mx-auto max-w-3xl space-y-6"
            >
              <div className="text-center">
                <Eyebrow className="text-[#806B52]">Preview Mode</Eyebrow>
                <h1 className="mt-2 font-serif-display text-3xl">
                  This is how your memory will unfold.
                </h1>
              </div>

              <MemoryCardView
                memory={previewRecord}
                authorLabel={
                  session.contributor.displayMode === 'anonymous'
                    ? 'Anonymous'
                    : session.contributor.realName
                }
              />

              <div className="flex flex-wrap justify-between gap-3">
                <Button variant="outlineDark" onClick={() => setView('editor')}>
                  <Edit3 className="h-4 w-4" />
                  Keep Editing
                </Button>
                <Button
                  variant="gold"
                  size="lg"
                  onClick={() => void persistMemory('submitted')}
                  disabled={saving}
                >
                  <Sparkles className="h-4 w-4" />
                  {saving ? 'Tucking inside...' : 'Seal & Submit Memory'}
                </Button>
              </div>
            </motion.div>
          )}

          {/* 4. THANK YOU CONFIRMATION — Add More Memories ABOVE, Continuation Link BELOW */}
          {view === 'thankyou' && (
            <motion.div
              key="view-thankyou"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative mx-auto max-w-2xl py-8 text-center"
            >
              <ConfettiBurst />

              {/* Playful corner stamps */}
              <div className="pointer-events-none absolute -right-2 top-0 hidden sm:block">
                <PostageStamp label="SEALED" sublabel="NO PEEKING" />
              </div>
              <div className="pointer-events-none absolute left-2 top-8 hidden animate-wiggle-soft sm:block">
                <DoodleHeart color="#D97585" className="h-9 w-9" />
              </div>

              <div className="relative mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#FFFCF6] bg-gradient-to-br from-[#E07A5F] via-[#E8A838] to-[#7D4E7B] text-[#FFFCF6] shadow-[0_18px_38px_-12px_rgba(224,122,95,0.55)]">
                <Sparkles className="h-9 w-9" />
              </div>

              <div className="flex justify-center">
                <StickerBadge tone="sage" rotate="-rotate-2">
                  Saved · 100% Hidden Until Midnight
                </StickerBadge>
              </div>

              <h1 className="mt-4 font-serif-display text-4xl font-normal leading-tight text-[#2A211B] sm:text-5xl">
                A little piece of you is now part of{' '}
                <span className="italic text-[#D96B4F]">something special.</span>
              </h1>

              <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-[#5F4E40]">
                Your memory is locked inside <strong>{session.capsule.title}</strong> until{' '}
                {formatIST(session.capsule.revealAt)}.{' '}
                <span className="font-medium text-[#7D4E7B]">
                  {session.capsule.ownerName} has zero clues. Act completely innocent.
                </span>
              </p>

              {/* Cheecky progress pill */}
              <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full border border-[#F0BFA9] bg-[#FDEEE7] px-4 py-1.5 text-xs font-medium text-[#A44A34]">
                <DoodleSparkle color="#E07A5F" className="h-4 w-4" />
                {usedCount} of {maxCount} memory slots filled
                {remainingSlots > 0 ? ` — ${remainingSlots} more waiting for your chaos & love!` : ' — you filled the whole set!'}
              </div>

              {/* PRIMARY ACTIONS FIRST: Add Another Memory ABOVE the continuation link */}
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {remainingSlots > 0 && session.canEdit && (
                  <Button
                    variant="gold"
                    size="lg"
                    className="shadow-[0_14px_34px_-12px_rgba(224,122,95,0.55)]"
                    onClick={() => setView('select')}
                  >
                    <Plus className="h-4 w-4" />
                    Add Another Memory ({remainingSlots} left)
                  </Button>
                )}
                <Button variant="midnight" size="lg" onClick={() => setView('select')}>
                  View My Submissions
                </Button>
              </div>

              {/* SECONDARY: Private Continuation Link tucked neatly BELOW */}
              <div className="relative mt-10 rounded-[2rem] border-2 border-dashed border-[#D1B3D0] bg-[#FFFCF6] p-6 text-left shadow-[0_14px_36px_-22px_rgba(42,33,27,0.28)]">
                <WashiTape color="plum" className="absolute -top-2.5 left-10 -rotate-2" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7D4E7B]">
                    Your Private Continuation Link
                  </p>
                  <span className="font-hand text-lg text-[#D96B4F]">bookmark me!</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#5F4E40]">
                  Save this secret link to edit typos, swap a funnier photo, or add the remaining memories before {formatIST(session.capsule.sealAt)}.
                </p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <input
                    readOnly
                    value={continuationUrl}
                    className="flex-1 rounded-xl border border-[#D1B3D0]/70 bg-[#F9F3FA] px-4 py-2.5 text-xs text-[#2A211B] focus:outline-none"
                  />
                  <Button
                    variant="midnight"
                    size="sm"
                    onClick={async () => {
                      if (await copyToClipboard(continuationUrl)) {
                        setCopiedLink(true);
                        toast('Secret continuation link copied!', { kind: 'success' });
                        setTimeout(() => setCopiedLink(false), 2000);
                      }
                    }}
                  >
                    {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedLink ? 'Copied!' : 'Copy Link'}
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={async () => {
            if (!token || !deleteTarget) return;
            await capsuleService.deleteContributorMemory(token, deleteTarget.id);
            toast('Memory deleted', { kind: 'info' });
            setDeleteTarget(null);
            await loadSession();
          }}
          title="Delete this memory?"
          description="You can remove your drafts and submissions anytime before the capsule seals."
          confirmLabel="Delete"
          destructive
        />
      </main>
    </div>
  );
}
