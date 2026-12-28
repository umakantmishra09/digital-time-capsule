import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Upload, RotateCcw, AlertCircle } from 'lucide-react';
import { UPLOAD_LIMITS } from '@/lib/constants';
import { formatDuration, formatBytes } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

export function VoiceRecorder({
  onRecorded,
}: {
  onRecorded: (file: File, durationSeconds: number, previewUrl: string) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [levels, setLevels] = useState<number[]>(Array(20).fill(18));

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const startedAtRef = useRef<number>(0);

  const cleanupStream = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
  };

  useEffect(() => cleanupStream, []);

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('In-browser recording is not available here. You can upload an existing audio file instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      startedAtRef.current = Date.now();
      setElapsed(0);

      // Live waveform visualization via Web Audio API
      try {
        const ctx = new AudioContext();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const loop = () => {
          analyser.getByteFrequencyData(data);
          const sampled = Array.from({ length: 20 }, (_, i) =>
            Math.max(14, Math.min(100, Math.round((data[i % data.length] / 255) * 100)))
          );
          setLevels(sampled);
          rafRef.current = requestAnimationFrame(loop);
        };
        rafRef.current = requestAnimationFrame(loop);
      } catch {
        // Fallback gentle pulse if AudioContext blocked
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const finalType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalType });
        const ext = finalType.includes('mp4') ? 'm4a' : 'webm';
        const duration = Math.min(
          UPLOAD_LIMITS.maxAudioSeconds,
          Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
        );
        const file = new File([blob], `voice-memory-${Date.now()}.${ext}`, {
          type: finalType.split(';')[0],
        });
        const previewUrl = URL.createObjectURL(blob);
        onRecorded(file, duration, previewUrl);
        setRecording(false);
        cleanupStream();
      };

      recorder.start(250);
      setRecording(true);

      timerRef.current = window.setInterval(() => {
        const sec = Math.floor((Date.now() - startedAtRef.current) / 1000);
        setElapsed(sec);
        if (sec >= UPLOAD_LIMITS.maxAudioSeconds) {
          recorder.stop();
        }
      }, 250);
    } catch {
      setError('Microphone permission was declined. Enable mic access or upload an audio clip below.');
      cleanupStream();
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handleUpload = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('audio/')) {
      setError('Please select a valid audio file (MP3, WAV, M4A, OGG, or WebM).');
      return;
    }
    if (file.size > UPLOAD_LIMITS.maxAudioBytes) {
      setError(`Audio file must be under ${formatBytes(UPLOAD_LIMITS.maxAudioBytes)}.`);
      return;
    }
    const url = URL.createObjectURL(file);
    const probe = new Audio(url);
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > UPLOAD_LIMITS.maxAudioSeconds + 2) {
        URL.revokeObjectURL(url);
        setError('Voice messages must be 3 minutes or shorter.');
        return;
      }
      onRecorded(file, Math.round(probe.duration || 0), url);
    };
    probe.onerror = () => {
      onRecorded(file, 0, url);
    };
  };

  return (
    <div className="space-y-4 rounded-3xl border border-[#806B52]/20 bg-[#F5F0E6]/80 p-6">
      <div className="flex flex-col items-center text-center">
        <div className="mb-4 flex h-14 items-center justify-center gap-1">
          {levels.map((val, idx) => (
            <span
              key={idx}
              className="w-1.5 rounded-full transition-all duration-100"
              style={{
                height: `${recording ? val : 18}%`,
                backgroundColor: recording ? '#C9A66B' : 'rgba(128,107,82,0.28)',
              }}
            />
          ))}
        </div>

        <p className="font-serif-display text-2xl tabular-nums text-[#2A231B]">
          {formatDuration(elapsed)} <span className="text-sm text-[#806B52]">/ 3:00</span>
        </p>
        <p className="mt-1 text-xs text-[#5C4F40]">
          {recording
            ? 'Recording your voice — speak softly, take your time.'
            : 'Record right from your microphone or upload a clip.'}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {!recording ? (
            <Button type="button" variant="midnight" onClick={startRecording}>
              <Mic className="h-4 w-4" />
              Start Recording
            </Button>
          ) : (
            <Button type="button" variant="danger" onClick={stopRecording}>
              <Square className="h-3.5 w-3.5 fill-current" />
              Stop & Save Clip
            </Button>
          )}

          <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-[#806B52]/30 bg-white/70 px-5 text-sm font-medium text-[#2A231B] transition hover:border-[#806B52]/60 hover:bg-white">
            <Upload className="h-4 w-4 text-[#806B52]" />
            Upload Audio
            <input
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                handleUpload(e.target.files?.[0]);
                e.currentTarget.value = '';
              }}
            />
          </label>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-left text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="ml-auto text-red-600 underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
