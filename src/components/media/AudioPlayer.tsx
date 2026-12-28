import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2 } from 'lucide-react';
import { cn, formatDuration } from '@/lib/utils';

const BARS = [28, 52, 74, 42, 86, 60, 92, 48, 70, 56, 80, 38, 66, 90, 50, 72, 44, 64, 82, 46, 58, 78, 36, 62, 70, 42, 54, 30];

export function AudioPlayer({
  src,
  durationHint,
  tone = 'light',
  className,
}: {
  src: string;
  durationHint?: number | null;
  tone?: 'light' | 'dark';
  className?: string;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(durationHint ?? 0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setCurrent(audio.currentTime);
    const onMeta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onEnded = () => {
      setPlaying(false);
      setCurrent(0);
    };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('ended', onEnded);
    };
  }, [src]);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  };

  const progress = duration > 0 ? Math.min(1, current / duration) : 0;

  const seek = (ratio: number) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    audio.currentTime = Math.max(0, Math.min(duration, ratio * duration));
    setCurrent(audio.currentTime);
  };

  return (
    <div
      className={cn(
        'flex items-center gap-4 rounded-2xl border p-4',
        tone === 'light'
          ? 'border-[#806B52]/20 bg-[#F5F0E6] text-[#2A231B]'
          : 'border-[#C9A66B]/25 bg-[#101522]/70 text-[#F5F0E6]',
        className
      )}
    >
      {/* Never autoplays */}
      <audio ref={audioRef} src={src} preload="metadata" />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Pause voice message' : 'Play voice message'}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#C9A66B] text-[#101522] shadow-md transition hover:bg-[#D8BA85] active:scale-95"
      >
        {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
      </button>

      <div className="min-w-0 flex-1">
        <div
          className="flex h-10 cursor-pointer items-center gap-[3px]"
          role="slider"
          aria-label="Audio playback progress"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(current)}
          tabIndex={0}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            seek((e.clientX - rect.left) / rect.width);
          }}
        >
          {BARS.map((height, i) => {
            const ratio = i / BARS.length;
            const active = ratio <= progress;
            return (
              <span
                key={i}
                className={cn(
                  'flex-1 rounded-full transition-all duration-150',
                  active
                    ? 'bg-[#C9A66B]'
                    : tone === 'light'
                    ? 'bg-[#806B52]/22'
                    : 'bg-[#F5F0E6]/22'
                )}
                style={{ height: `${playing && active ? Math.min(100, height + 10) : height}%` }}
              />
            );
          })}
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px] tabular-nums opacity-70">
          <span>{formatDuration(current)}</span>
          <span className="inline-flex items-center gap-1">
            <Volume2 className="h-3 w-3" />
            {formatDuration(duration)}
          </span>
        </div>
      </div>
    </div>
  );
}
