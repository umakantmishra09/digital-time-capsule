import { useState } from 'react';
import { Calendar, Download, Heart, Sparkles, User } from 'lucide-react';
import { MEMORY_TYPE_MAP } from '@/lib/constants';
import { cn, formatIST, triggerDownload, downloadTextAsFile } from '@/lib/utils';
import type { MemoryRecord, RevealedMemory } from '@/types';
import { MemoryTypeIcon } from './MemoryIcon';
import { AudioPlayer } from './media/AudioPlayer';

export function MemoryCardView({
  memory,
  authorLabel,
  showFavorite = false,
  onToggleFavorite,
  showDownloads = false,
  tone = 'light',
  className,
}: {
  memory: MemoryRecord | RevealedMemory;
  authorLabel?: string;
  showFavorite?: boolean;
  onToggleFavorite?: () => void;
  showDownloads?: boolean;
  tone?: 'light' | 'dark';
  className?: string;
}) {
  const meta = MEMORY_TYPE_MAP[memory.memoryType];
  const isFav = 'isFavorite' in memory ? memory.isFavorite : false;
  const resolvedAuthor =
    authorLabel ?? ('displayAuthor' in memory ? memory.displayAuthor : 'Your draft preview');
  const [activePhoto, setActivePhoto] = useState(0);

  const photos = memory.media.filter((m) => m.mediaType === 'photo');
  const audioItems = memory.media.filter((m) => m.mediaType === 'audio');
  const videoItems = memory.media.filter((m) => m.mediaType === 'video');

  const handleDownloadLetter = () => {
    const lines = [
      memory.title || meta.label,
      `From: ${resolvedAuthor}`,
      `Category: ${memory.category}`,
      memory.memoryDate ? `Memory Date: ${memory.memoryDate}` : '',
      memory.promiseDate ? `Promise For: ${memory.promiseDate}` : '',
      '',
      memory.promptUsed ? `Prompt: "${memory.promptUsed}"\n` : '',
      memory.body,
      memory.punchline ? `\nThe Story / Punchline:\n${memory.punchline}` : '',
      '',
      '— Preserved inside Digital Time Capsule',
    ]
      .filter(Boolean)
      .join('\n');
    const safeTitle = (memory.title || meta.label).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadTextAsFile(lines, `${safeTitle}.txt`);
  };

  return (
    <article
      className={cn(
        'relative overflow-hidden rounded-[2rem] border p-6 sm:p-10',
        tone === 'light'
          ? 'surface-letter border-[#806B52]/18 text-[#2A231B]'
          : 'border-[#C9A66B]/28 bg-[#171E2D]/92 text-[#F5F0E6] shadow-[0_30px_90px_-30px_rgba(0,0,0,0.8)]',
        className
      )}
    >
      {/* Decorative top rule */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em]',
              tone === 'light'
                ? 'bg-[#E9DFCD]/85 text-[#5C462F]'
                : 'bg-[#C9A66B]/16 text-[#E8CFA1]'
            )}
          >
            <MemoryTypeIcon type={memory.memoryType} className="h-3.5 w-3.5" />
            {meta.label}
          </span>
          <span
            className={cn(
              'rounded-full border px-3 py-1 text-[11px] tracking-wide',
              tone === 'light'
                ? 'border-[#806B52]/20 text-[#806B52]'
                : 'border-[#F5F0E6]/15 text-[#F5F0E6]/65'
            )}
          >
            {memory.category}
          </span>
          {memory.isPostReveal && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#C9A66B]/20 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-[#C9A66B]">
              <Sparkles className="h-2.5 w-2.5" />
              Added Post-Reveal
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {showDownloads && (
            <button
              type="button"
              onClick={handleDownloadLetter}
              aria-label="Download memory text"
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full border transition',
                tone === 'light'
                  ? 'border-[#806B52]/22 text-[#5C4F40] hover:bg-[#E9DFCD]'
                  : 'border-[#F5F0E6]/15 text-[#F5F0E6]/70 hover:bg-white/10'
              )}
            >
              <Download className="h-4 w-4" />
            </button>
          )}
          {showFavorite && onToggleFavorite && (
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition',
                isFav
                  ? 'border-[#C9A66B] bg-[#C9A66B]/20 text-[#C9A66B]'
                  : tone === 'light'
                  ? 'border-[#806B52]/22 text-[#5C4F40] hover:bg-[#E9DFCD]'
                  : 'border-[#F5F0E6]/15 text-[#F5F0E6]/70 hover:bg-white/10'
              )}
            >
              <Heart className={cn('h-3.5 w-3.5', isFav && 'fill-current')} />
              {isFav ? 'Treasured' : 'Favorite'}
            </button>
          )}
        </div>
      </div>

      {/* Title */}
      {memory.title && (
        <h2 className="font-serif-display text-2xl font-medium leading-tight tracking-tight sm:text-4xl">
          {memory.title}
        </h2>
      )}

      {/* Guided prompt used */}
      {memory.promptUsed && (
        <p
          className={cn(
            'mt-3 border-l-2 pl-4 font-editorial text-base italic sm:text-lg',
            tone === 'light'
              ? 'border-[#C9A66B] text-[#806B52]'
              : 'border-[#C9A66B]/70 text-[#E8CFA1]/80'
          )}
        >
          “{memory.promptUsed}”
        </p>
      )}

      {/* Photo Gallery */}
      {photos.length > 0 && (
        <div className="mt-7 space-y-4">
          <div className="overflow-hidden rounded-2xl border border-[#806B52]/18 bg-[#101522]/5">
            {photos[activePhoto]?.url ? (
              <img
                src={photos[activePhoto].url}
                alt={photos[activePhoto].caption || 'Shared memory photograph'}
                className="max-h-[460px] w-full object-cover"
              />
            ) : (
              <div className="flex h-64 items-center justify-center text-sm opacity-60">
                Photograph preview unavailable
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="font-hand text-2xl leading-snug text-[#C9A66B] sm:text-[1.65rem]">
              {photos[activePhoto]?.caption || 'A cherished moment'}
            </p>
            {showDownloads && photos[activePhoto]?.url && (
              <button
                type="button"
                onClick={() =>
                  triggerDownload(photos[activePhoto].url!, photos[activePhoto].fileName || 'memory.jpg')
                }
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition',
                  tone === 'light'
                    ? 'border-[#806B52]/25 text-[#5C4F40] hover:bg-[#E9DFCD]'
                    : 'border-[#F5F0E6]/20 text-[#F5F0E6]/75 hover:bg-white/10'
                )}
              >
                <Download className="h-3.5 w-3.5" />
                Download photo
              </button>
            )}
          </div>

          {photos.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {photos.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setActivePhoto(idx)}
                  className={cn(
                    'relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition',
                    idx === activePhoto
                      ? 'border-[#C9A66B] shadow-md'
                      : 'border-transparent opacity-65 hover:opacity-100'
                  )}
                >
                  {photo.url && (
                    <img src={photo.url} alt="" className="h-full w-full object-cover" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Voice Audio */}
      {audioItems.length > 0 && (
        <div className="mt-7 space-y-3">
          {audioItems.map((clip) =>
            clip.url ? (
              <div key={clip.id} className="space-y-2">
                <AudioPlayer src={clip.url} durationHint={clip.durationSeconds} tone={tone} />
                {showDownloads && (
                  <button
                    type="button"
                    onClick={() => triggerDownload(clip.url!, clip.fileName || 'voice-memory.webm')}
                    className="inline-flex items-center gap-1.5 text-xs opacity-70 hover:text-[#C9A66B] hover:opacity-100"
                  >
                    <Download className="h-3 w-3" /> Download voice note
                  </button>
                )}
              </div>
            ) : null
          )}
        </div>
      )}

      {/* Video */}
      {videoItems.length > 0 && (
        <div className="mt-7 space-y-3">
          {videoItems.map((clip) =>
            clip.url ? (
              <div key={clip.id} className="space-y-2">
                <div className="overflow-hidden rounded-2xl border border-[#806B52]/20 bg-black">
                  <video
                    src={clip.url}
                    controls
                    preload="metadata"
                    className="max-h-[440px] w-full"
                  />
                </div>
                {showDownloads && (
                  <button
                    type="button"
                    onClick={() => triggerDownload(clip.url!, clip.fileName || 'video-memory.mp4')}
                    className="inline-flex items-center gap-1.5 text-xs opacity-70 hover:text-[#C9A66B] hover:opacity-100"
                  >
                    <Download className="h-3 w-3" /> Download video
                  </button>
                )}
              </div>
            ) : null
          )}
        </div>
      )}

      {/* Promise Target Date */}
      {memory.memoryType === 'promise' && memory.promiseDate && (
        <div
          className={cn(
            'mt-6 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium',
            tone === 'light'
              ? 'border-[#6A836B]/30 bg-[#6A836B]/10 text-[#3F5340]'
              : 'border-[#C9A66B]/35 bg-[#C9A66B]/12 text-[#E8CFA1]'
          )}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Promise kept for: {memory.promiseDate}
        </div>
      )}

      {/* Body text */}
      {memory.body && (
        <div
          className={cn(
            'mt-6 whitespace-pre-wrap font-editorial text-xl leading-relaxed sm:text-[1.42rem] sm:leading-[1.72]',
            tone === 'light' ? 'text-[#2A231B]' : 'text-[#F5F0E6]/92'
          )}
        >
          {memory.body}
        </div>
      )}

      {/* Inside joke punchline */}
      {memory.memoryType === 'inside_joke' && memory.punchline && (
        <div
          className={cn(
            'mt-6 rounded-2xl border p-5',
            tone === 'light'
              ? 'border-[#C9A66B]/35 bg-[#E9DFCD]/55'
              : 'border-[#C9A66B]/30 bg-[#C9A66B]/10'
          )}
        >
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A66B]">
            The Story Behind It
          </p>
          <p className="mt-2 font-editorial text-lg italic leading-relaxed">
            {memory.punchline}
          </p>
        </div>
      )}

      {/* Signature Footer */}
      <footer
        className={cn(
          'mt-8 flex flex-wrap items-center justify-between gap-4 border-t pt-6',
          tone === 'light' ? 'border-[#806B52]/16' : 'border-[#F5F0E6]/12'
        )}
      >
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-full',
              tone === 'light' ? 'bg-[#E9DFCD] text-[#806B52]' : 'bg-[#C9A66B]/15 text-[#C9A66B]'
            )}
          >
            <User className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] opacity-55">Left with love by</p>
            <p className="font-hand text-2xl leading-none text-[#C9A66B]">{resolvedAuthor}</p>
          </div>
        </div>

        {(memory.memoryDate || memory.submittedAt) && (
          <div className="flex items-center gap-1.5 text-xs opacity-60">
            <Calendar className="h-3.5 w-3.5" />
            <span>
              {memory.memoryDate
                ? formatIST(memory.memoryDate, 'MMM d, yyyy')
                : formatIST(memory.submittedAt!, 'MMM d, yyyy')}
            </span>
          </div>
        )}
      </footer>
    </article>
  );
}
