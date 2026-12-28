import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Image as ImageIcon,
  Lock,
  Share2,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  NEW_YEAR_2027_REVEAL_UTC,
  NEW_YEAR_2027_SEAL_UTC,
  THEME_PRESETS,
  buildDefaultInvitationMessage,
} from '@/lib/constants';
import { compressImage, copyToClipboard, formatIST } from '@/lib/utils';
import { createCapsuleSchema } from '@/schemas';
import { capsuleService } from '@/services/capsuleService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Capsule, ThemePresetId } from '@/types';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SandboxBanner } from '@/components/layout/SandboxBanner';
import { CapsuleCover } from '@/components/brand/CapsuleVisual';
import { Starfield } from '@/components/brand/Starfield';
import { Button } from '@/components/ui/Button';
import { Eyebrow } from '@/components/ui/Badge';

const STEPS = ['Details', 'Cover & Theme', 'Invitation', 'Review'];

export function CreateCapsulePage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [step, setStep] = useState(0);
  const [ownerName, setOwnerName] = useState('');
  const [title, setTitle] = useState('');
  const [themePreset, setThemePreset] = useState<ThemePresetId>('midnight_gold');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | undefined>(undefined);
  const [invitationMessage, setInvitationMessage] = useState('');
  const [messageTouched, setMessageTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdCapsule, setCreatedCapsule] = useState<Capsule | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth', { state: { from: '/create' }, replace: true });
    } else if (user && !ownerName) {
      setOwnerName(user.fullName);
    }
  }, [user, loading, navigate, ownerName]);

  useEffect(() => {
    if (!messageTouched) {
      setInvitationMessage(buildDefaultInvitationMessage(ownerName, title));
    }
  }, [ownerName, title, messageTouched]);

  const handleCoverPick = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('Please upload a JPG, PNG, or WebP image', { kind: 'error' });
      return;
    }
    const compressed = await compressImage(file, 1600, 0.85);
    setCoverFile(compressed);
    setCoverPreview(URL.createObjectURL(compressed));
  };

  const nextStep = () => {
    setError(null);
    if (step === 0) {
      if (!ownerName.trim()) return setError('Please enter your name.');
      if (title.trim().length < 2) return setError('Give your capsule a meaningful title.');
    }
    if (step === 2 && invitationMessage.trim().length < 10) {
      return setError('Write a brief personal invitation message.');
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleCreate = async () => {
    if (!user) return;
    setError(null);
    const parsed = createCapsuleSchema.safeParse({
      ownerName,
      title,
      themePreset,
      invitationMessage,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setSubmitting(true);
    try {
      const cap = await capsuleService.createCapsule(user.id, {
        ...parsed.data,
        coverFile,
      });
      setCreatedCapsule(cap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create capsule.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdCapsule) {
    const inviteUrl = `${window.location.origin}/invite/${createdCapsule.inviteSlug}`;
    const shareText = `${createdCapsule.invitationMessage}\n\nLeave your memory here: ${inviteUrl}`;

    return (
      <div className="min-h-screen surface-midnight text-[#F5F0E6]">
        <Starfield count={56} />
        <div className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-4 py-14 text-center sm:px-6">
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 180, damping: 18 }}
            className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#C9A66B]/60 bg-[#C9A66B]/18 text-[#C9A66B] shadow-[0_0_50px_rgba(201,166,107,0.45)]"
          >
            <Sparkles className="h-7 w-7" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.7 }}
          >
            <Eyebrow>Capsule Created</Eyebrow>
            <h1 className="mt-3 font-serif-display text-3xl font-normal sm:text-5xl">
              Your capsule is ready.
            </h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#F5F0E6]/74 sm:text-base">
              Now invite the people who will make it unforgettable.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.3, duration: 0.7 }}
            className="mt-9 w-full max-w-md overflow-hidden rounded-[2rem] border border-[#C9A66B]/30 bg-[#171E2D]/85 p-4 shadow-2xl"
          >
            <CapsuleCover
              themePreset={createdCapsule.themePreset}
              coverUrl={createdCapsule.coverUrl || coverPreview}
              title={createdCapsule.title}
              className="aspect-[16/10] w-full"
            />
            <div className="p-4 text-left">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#C9A66B]">
                New Year 2027 · Unlocks Jan 1
              </p>
              <h2 className="mt-1 font-serif-display text-2xl">{createdCapsule.title}</h2>
              <p className="mt-1 text-xs text-[#F5F0E6]/60">Curated by {createdCapsule.ownerName}</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="mt-8 w-full max-w-xl rounded-3xl border border-[#F5F0E6]/12 bg-[#171E2D]/70 p-5"
          >
            <p className="mb-2 text-left text-[11px] uppercase tracking-[0.18em] text-[#F5F0E6]/55">
              Unique Invitation Link
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                readOnly
                value={inviteUrl}
                className="flex-1 rounded-xl border border-[#F5F0E6]/14 bg-[#101522] px-4 py-3 text-xs text-[#F5F0E6]/88 focus:outline-none"
              />
              <Button
                variant="gold"
                onClick={async () => {
                  const ok = await copyToClipboard(inviteUrl);
                  if (ok) {
                    setCopied(true);
                    toast('Invitation link copied', { kind: 'success' });
                    setTimeout(() => setCopied(false), 2500);
                  }
                }}
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy Link'}
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F5F0E6]/16 bg-white/5 px-4 py-2 text-xs text-[#F5F0E6]/85 transition hover:border-[#C9A66B]/50"
              >
                <Share2 className="h-3.5 w-3.5 text-[#C9A66B]" />
                Share on WhatsApp
              </a>
              <a
                href={`mailto:?subject=${encodeURIComponent(`Leave a memory inside "${createdCapsule.title}"`)}&body=${encodeURIComponent(shareText)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F5F0E6]/16 bg-white/5 px-4 py-2 text-xs text-[#F5F0E6]/85 transition hover:border-[#C9A66B]/50"
              >
                Share via Email
              </a>
            </div>
          </motion.div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button
              variant="ivory"
              onClick={() => navigate(`/capsules/${createdCapsule.id}`)}
            >
              Open Capsule Dashboard
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outlineLight"
              onClick={() => window.open(inviteUrl, '_blank')}
            >
              Preview Invitation Page
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen surface-paper text-[#2A231B]">
      <SandboxBanner />
      <SiteHeader tone="light" />

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Eyebrow className="text-[#806B52]">New Year 2027 Edition</Eyebrow>
            <h1 className="mt-2 font-serif-display text-3xl font-normal sm:text-4xl">
              Create Your Time Capsule
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {STEPS.map((label, i) => (
              <div key={label} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => i < step && setStep(i)}
                  className={`flex h-7 items-center gap-1.5 rounded-full px-3 text-[11px] font-medium transition ${
                    i === step
                      ? 'bg-[#101522] text-[#F5F0E6]'
                      : i < step
                      ? 'bg-[#C9A66B]/25 text-[#5A421D]'
                      : 'bg-[#E9DFCD]/70 text-[#806B52]/70'
                  }`}
                >
                  {i < step ? <Check className="h-3 w-3" /> : i + 1}
                  <span className="hidden sm:inline">{label}</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-10 lg:grid-cols-12">
          {/* Form Column */}
          <div className="lg:col-span-7">
            <div className="surface-letter rounded-[2rem] border border-[#806B52]/18 p-6 sm:p-9">
              <AnimatePresence mode="wait">
                {step === 0 && (
                  <motion.div
                    key="step-0"
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    transition={{ duration: 0.28 }}
                    className="space-y-6"
                  >
                    <div>
                      <h2 className="font-serif-display text-2xl">First, give it a name.</h2>
                      <p className="mt-1 text-sm text-[#5C4F40]">
                        This is what your friends and loved ones will see when they open your invitation.
                      </p>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#806B52]">
                        Your Name
                      </label>
                      <input
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="e.g., Priya"
                        className="w-full rounded-xl border border-[#806B52]/25 bg-[#F5F0E6]/60 px-4 py-3 text-sm text-[#2A231B] focus:border-[#C9A66B] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#806B52]">
                        Capsule Title
                      </label>
                      <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g., Letters Before Midnight 2027"
                        className="w-full rounded-xl border border-[#806B52]/25 bg-[#F5F0E6]/60 px-4 py-3 font-serif-display text-lg text-[#2A231B] focus:border-[#C9A66B] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div className="flex items-start gap-3 rounded-2xl border border-[#806B52]/16 bg-[#E9DFCD]/45 p-4 text-xs text-[#5C4F40]">
                      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#806B52]" />
                      <span>
                        <strong>New Year 2027 Schedule:</strong> Collection closes{' '}
                        {formatIST(NEW_YEAR_2027_SEAL_UTC)} and unlocks automatically on{' '}
                        {formatIST(NEW_YEAR_2027_REVEAL_UTC)}. Early manual sealing is disabled.
                      </span>
                    </div>
                  </motion.div>
                )}

                {step === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    transition={{ duration: 0.28 }}
                    className="space-y-6"
                  >
                    <div>
                      <h2 className="font-serif-display text-2xl">Choose its atmosphere.</h2>
                      <p className="mt-1 text-sm text-[#5C4F40]">
                        Pick a preset aesthetic and optionally upload a cherished cover photograph.
                      </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {THEME_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setThemePreset(preset.id)}
                          className={`group overflow-hidden rounded-2xl border text-left transition ${
                            themePreset === preset.id
                              ? 'border-[#C9A66B] ring-2 ring-[#C9A66B]/40'
                              : 'border-[#806B52]/18 hover:border-[#806B52]/45'
                          }`}
                        >
                          <div
                            className="h-20 w-full"
                            style={{ background: preset.gradient }}
                          />
                          <div className="bg-white/80 p-3">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium text-[#2A231B]">
                                {preset.name}
                              </span>
                              {themePreset === preset.id && (
                                <Check className="h-4 w-4 text-[#C9A66B]" />
                              )}
                            </div>
                            <p className="text-[11px] text-[#806B52]">{preset.subtitle}</p>
                          </div>
                        </button>
                      ))}
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-[#806B52]">
                        Cover Photograph (Optional)
                      </label>
                      {coverPreview ? (
                        <div className="relative overflow-hidden rounded-2xl border border-[#806B52]/20">
                          <img
                            src={coverPreview}
                            alt="Selected cover preview"
                            className="h-44 w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setCoverFile(null);
                              setCoverPreview(undefined);
                            }}
                            className="absolute right-3 top-3 rounded-full bg-[#101522]/80 p-1.5 text-white hover:bg-[#101522]"
                            aria-label="Remove cover photo"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#806B52]/35 bg-[#F5F0E6]/60 px-4 py-8 text-center transition hover:border-[#C9A66B] hover:bg-[#E9DFCD]/35">
                          <Upload className="mb-2 h-6 w-6 text-[#806B52]" />
                          <span className="text-sm font-medium text-[#2A231B]">
                            Upload a cover photograph
                          </span>
                          <span className="mt-1 text-xs text-[#806B52]">
                            JPG, PNG, or WebP · automatically optimized
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => void handleCoverPick(e.target.files?.[0])}
                          />
                        </label>
                      )}
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step-2"
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    transition={{ duration: 0.28 }}
                    className="space-y-5"
                  >
                    <div>
                      <h2 className="font-serif-display text-2xl">Write your invitation note.</h2>
                      <p className="mt-1 text-sm text-[#5C4F40]">
                        We drafted a gentle starting point — make it sound like you.
                      </p>
                    </div>
                    <textarea
                      rows={8}
                      value={invitationMessage}
                      onChange={(e) => {
                        setMessageTouched(true);
                        setInvitationMessage(e.target.value);
                      }}
                      className="w-full rounded-2xl border border-[#806B52]/25 bg-[#F5F0E6]/60 p-4 font-editorial text-lg leading-relaxed text-[#2A231B] focus:border-[#C9A66B] focus:bg-white focus:outline-none"
                    />
                    <div className="flex items-center justify-between text-xs text-[#806B52]">
                      <button
                        type="button"
                        onClick={() => {
                          setMessageTouched(false);
                          setInvitationMessage(buildDefaultInvitationMessage(ownerName, title));
                        }}
                        className="underline underline-offset-4 hover:text-[#2A231B]"
                      >
                        Reset to suggested message
                      </button>
                      <span>{invitationMessage.length} / 1200</span>
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="step-3"
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    transition={{ duration: 0.28 }}
                    className="space-y-6"
                  >
                    <div>
                      <h2 className="font-serif-display text-2xl">Ready to seal the invitation?</h2>
                      <p className="mt-1 text-sm text-[#5C4F40]">
                        You can still edit your cover and invitation note later from Settings.
                      </p>
                    </div>

                    <div className="space-y-3 rounded-2xl border border-[#806B52]/16 bg-[#F5F0E6]/75 p-5 text-sm">
                      <div className="flex justify-between gap-4">
                        <span className="text-[#806B52]">Title</span>
                        <span className="font-medium text-right">{title}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-[#806B52]">Created by</span>
                        <span className="font-medium">{ownerName}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-[#806B52]">Collection deadline</span>
                        <span className="font-medium text-right">{formatIST(NEW_YEAR_2027_SEAL_UTC)}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-[#806B52]">Automatic unlock</span>
                        <span className="font-medium text-right">{formatIST(NEW_YEAR_2027_REVEAL_UTC)}</span>
                      </div>
                    </div>

                    <p className="whitespace-pre-wrap rounded-2xl border border-[#806B52]/14 bg-white/75 p-4 font-editorial text-base italic leading-relaxed text-[#5C4F40]">
                      “{invitationMessage}”
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {error && (
                <p className="mt-5 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                  {error}
                </p>
              )}

              <div className="mt-8 flex items-center justify-between gap-3 border-t border-[#806B52]/14 pt-6">
                <Button
                  type="button"
                  variant="ghostDark"
                  onClick={() => (step === 0 ? navigate(-1) : setStep((s) => s - 1))}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>

                {step < STEPS.length - 1 ? (
                  <Button type="button" variant="midnight" onClick={nextStep}>
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="gold"
                    onClick={handleCreate}
                    disabled={submitting}
                  >
                    <Sparkles className="h-4 w-4" />
                    {submitting ? 'Creating Capsule...' : 'Create Time Capsule'}
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Live Preview Column */}
          <div className="lg:col-span-5">
            <div className="sticky top-24">
              <p className="mb-3 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#806B52]">
                <ImageIcon className="h-3.5 w-3.5" />
                Live Invitation Preview
              </p>
              <div className="overflow-hidden rounded-[2rem] border border-[#806B52]/20 bg-[#101522] p-4 text-[#F5F0E6] shadow-2xl">
                <CapsuleCover
                  themePreset={themePreset}
                  coverUrl={coverPreview}
                  title={title}
                  className="aspect-[16/10] w-full"
                />
                <div className="p-4">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#C9A66B]">
                    New Year 2027 · Private Capsule
                  </p>
                  <h3 className="mt-1.5 font-serif-display text-2xl leading-snug">
                    {title || 'Untitled Time Capsule'}
                  </h3>
                  <p className="mt-1 text-xs text-[#F5F0E6]/60">
                    From {ownerName || 'You'}
                  </p>
                  <p className="mt-4 line-clamp-4 font-editorial text-base italic leading-relaxed text-[#F5F0E6]/80">
                    “{invitationMessage}”
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
