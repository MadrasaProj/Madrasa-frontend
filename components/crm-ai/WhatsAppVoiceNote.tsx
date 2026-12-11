import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { Mic, Pause, Play } from "lucide-react";

interface WhatsAppVoiceNoteProps {
  src: string;
  outbound: boolean;
  played?: boolean;
  onPlay?: () => void;
  className?: string;
  label?: string;
  durationSeconds?: number | null;
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const value = Math.floor(seconds);
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

export function WhatsAppVoiceNote({ src, outbound, played = false, onPlay, className = "", label = "Voice message", durationSeconds }: WhatsAppVoiceNoteProps) {
  const initialDuration = durationSeconds && Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 0;
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(initialDuration);
  const [currentTime, setCurrentTime] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const progress = duration > 0 ? currentTime / duration : 0;
  const bars = Array.from({ length: 36 }, (_, index) => 5 + ((index * 17 + src.length * 7) % 17));

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setDuration(durationSeconds && Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 0);
    setLoadError(false);
  }, [src, durationSeconds]);

  const syncDuration = (reported: number) => {
    if (Number.isFinite(reported) && reported > 0) {
      setDuration(reported);
    }
  };

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
        onPlay?.();
      } catch {
        setPlaying(false);
        setLoadError(true);
      }
    } else {
      audio.pause();
    }
  };

  const seek = (event: MouseEvent<HTMLButtonElement>) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    audio.currentTime = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)) * duration;
  };

  return (
    <div className={`flex min-w-[220px] max-w-[280px] flex-wrap items-center gap-2.5 ${className}`}>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(event) => syncDuration(event.currentTarget.duration)}
        onDurationChange={(event) => syncDuration(event.currentTarget.duration)}
        onCanPlay={() => setLoadError(false)}
        onError={() => setLoadError(true)}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setCurrentTime(0); }}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => void toggle()}
        aria-label={playing ? "Pause voice note" : "Play voice note"}
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-white ${played ? "bg-[#0284c7]" : outbound ? "bg-emerald-700" : "bg-emerald-600"}`}
      >
        {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
      </button>
      <div className="min-w-0 flex-1">
        <button type="button" onClick={seek} aria-label="Seek voice note" className="flex h-8 w-full items-center gap-[3px]">
          {bars.map((height, index) => (
            <span
              key={index}
              className={`min-w-[2px] flex-1 rounded-full ${index / bars.length <= progress ? (played ? "bg-[#0284c7]" : "bg-emerald-700") : played ? "bg-[#0284c7]/35" : outbound ? "bg-black/35" : "bg-emerald-900/35"}`}
              style={{ height }}
            />
          ))}
        </button>
        <div className={`flex items-center justify-between text-[10px] ${outbound ? "text-black/60" : "text-gray-600"}`}>
          <span className={`inline-flex items-center gap-1 ${played ? "text-[#0284c7] font-semibold" : ""}`}><Mic className={`h-3 w-3 ${played ? "text-[#0284c7]" : ""}`} />{playing ? formatTime(currentTime) : label}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>
      {loadError && <p role="status" className="w-full pl-12 text-[10px] text-rose-700">Audio unavailable. Sync past chat to restore it.</p>}
    </div>
  );
}
