import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Pause, Play, Pointer, X } from "lucide-react";
import { Replayer } from "@rrweb/replay";
import { EventType, IncrementalSource, MouseInteractions, ReplayerEvents, type eventWithTime, type mousePosition } from "@rrweb/types";
import { Button } from "@/components/ui/button";
import { adminStudentTour, type AdminStudentTourStep } from "@/lib/admin-student-tour";
import { studentTourSubtitles, type TourSubtitle } from "./studentTourSubtitles";
import styles from "./StudentTourReplay.module.css";

type Chapter = { start: number; end: number };

type Recording = {
  viewport: { width: number; height: number };
  chapters: Record<AdminStudentTourStep, Chapter>;
  events: eventWithTime[];
};

const approachAndHoldMs = 850;
const pressWindowMs = 200;
const subtitleLeadMs = 1400;
const finalHoldMs = 1100;
const subtitleEvent = "student-tour-subtitle";

function prepareChapter(recording: Recording, chapter: Chapter, subtitles: readonly TourSubtitle[]) {
  const origin = recording.events[0].timestamp;
  const chapterStart = origin + chapter.start;
  const chapterEnd = origin + chapter.end;
  const events = recording.events.filter((event) => event.timestamp <= chapterEnd);
  const approaches = new Map<number, mousePosition>();

  events.forEach((event, index) => {
    if (event.timestamp < chapterStart || event.type !== EventType.IncrementalSnapshot) return;
    const tap = event.data;
    if (
      tap.source !== IncrementalSource.MouseInteraction || tap.type !== MouseInteractions.Click ||
      tap.id < 0 || tap.x === undefined || tap.y === undefined
    ) return;

    let pressIndex = index;
    for (let i = index - 1; i >= 0; i -= 1) {
      const previous = events[i];
      if (previous.timestamp < chapterStart || event.timestamp - previous.timestamp > pressWindowMs) break;
      if (previous.type !== EventType.IncrementalSnapshot || previous.data.source !== IncrementalSource.MouseInteraction) continue;
      if (previous.data.type === MouseInteractions.Click) break;
      if (previous.data.id === tap.id && (
        previous.data.type === MouseInteractions.MouseDown || previous.data.type === MouseInteractions.TouchStart
      )) {
        pressIndex = i;
      }
    }
    approaches.set(pressIndex, { id: tap.id, x: tap.x, y: tap.y, timeOffset: 0 });
  });

  const pacedEvents: eventWithTime[] = [];
  let delay = 0;
  let subtitleIndex = 0;
  for (const [index, event] of events.entries()) {
    while (
      subtitleIndex < subtitles.length &&
      chapterStart + subtitles[subtitleIndex].atMs <= event.timestamp
    ) {
      const timestamp = chapterStart + subtitles[subtitleIndex].atMs + delay;
      pacedEvents.push({
        type: EventType.Custom,
        data: { tag: subtitleEvent, payload: subtitleIndex },
        timestamp,
      });
      subtitleIndex += 1;
      delay += subtitleLeadMs;
    }

    const approach = approaches.get(index);
    if (approach) {
      // Move to the target first, then delay the press and its recorded UI changes together.
      pacedEvents.push({
        type: EventType.IncrementalSnapshot,
        data: { source: IncrementalSource.MouseMove, positions: [approach] },
        timestamp: event.timestamp + delay,
      });
      delay += approachAndHoldMs;
    }
    pacedEvents.push({ ...event, timestamp: event.timestamp + delay });
  }
  pacedEvents.push({
    type: EventType.Custom,
    data: { tag: "student-tour-end", payload: null },
    timestamp: chapterEnd + delay + finalHoldMs,
  });
  return pacedEvents;
}

const copy = {
  ml: { play: "പ്ലേ ചെയ്യുക", pause: "താൽക്കാലികമായി നിർത്തുക", close: "വീഡിയോ അടയ്ക്കുക", loading: "വീഡിയോ ലോഡ് ചെയ്യുന്നു…", error: "വീഡിയോ ലോഡ് ചെയ്യാനായില്ല.", retry: "വീണ്ടും ശ്രമിക്കുക" },
  eng: { play: "Play", pause: "Pause", close: "Close demo", loading: "Loading replay…", error: "The replay couldn’t load.", retry: "Retry" },
};

export default function StudentTourReplay({ step, lang, onClose }: {
  step: AdminStudentTourStep;
  lang: keyof typeof copy;
  onClose: () => void;
}) {
  const labels = copy[lang];
  const viewport = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const player = useRef<Replayer | null>(null);
  const position = useRef(0);
  const startAt = useRef(0);
  const [cursor, setCursor] = useState<HTMLElement | null>(null);
  const subtitles = studentTourSubtitles[step];
  const [subtitleIndex, setSubtitleIndex] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [playing, setPlaying] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const root = screen.current;
    const container = viewport.current;
    if (!root || !container) return;

    const controller = new AbortController();
    let replayer: Replayer | undefined;
    let observer: ResizeObserver | undefined;

    async function load() {
      const filename = step === "students/edit" ? "students-edit.json" : "students.json";
      const response = await fetch(`${import.meta.env.BASE_URL}tour/admin/${filename}`, { signal: controller.signal });
      if (!response.ok) throw new Error("Could not load the Students replay");
      const recording: Recording = await response.json();
      if (controller.signal.aborted || !root || !container) return;

      const chapter = recording.chapters[step];
      const { width, height } = recording.viewport;
      const events = prepareChapter(recording, chapter, subtitles);

      container.style.aspectRatio = `${width} / ${height}`;
      root.style.width = `${width}px`;
      root.style.height = `${height}px`;
      const resize = () => {
        const scale = Math.min(container.clientWidth / width, container.clientHeight / height);
        root.style.left = `${(container.clientWidth - width * scale) / 2}px`;
        root.style.transform = `scale(${scale})`;
      };
      observer = new ResizeObserver(resize);
      observer.observe(container);
      resize();

      replayer = new Replayer(events, {
        root,
        mouseTail: false,
        showWarning: false,
        plugins: [{
          handler(event) {
            if (event.type === EventType.Custom && event.data.tag === subtitleEvent &&
              typeof event.data.payload === "number") {
              setSubtitleIndex(event.data.payload);
            }
          },
        }],
      });
      player.current = replayer;
      startAt.current = chapter.start;
      position.current = chapter.start;
      replayer.on(ReplayerEvents.Finish, () => {
        position.current = startAt.current;
        setPlaying(false);
      });
      replayer.pause(chapter.start);
      setCursor(replayer.wrapper.querySelector<HTMLElement>(".replayer-mouse"));
      setStatus("ready");
    }

    load().catch(() => {
      if (!controller.signal.aborted) setStatus("error");
    });

    return () => {
      controller.abort();
      observer?.disconnect();
      replayer?.destroy();
      player.current = null;
    };
  }, [attempt, step, subtitles]);

  useEffect(() => {
    if (status === "ready") viewport.current?.parentElement?.scrollIntoView({ block: "nearest" });
  }, [status]);

  const togglePlayback = () => {
    const replayer = player.current;
    if (!replayer) return;
    if (playing) {
      position.current = replayer.getCurrentTime();
      replayer.pause();
    } else {
      if (position.current === startAt.current) setSubtitleIndex(0);
      replayer.play(position.current);
    }
    setPlaying(!playing);
  };

  return (
    <section aria-label={adminStudentTour[step].label[lang]}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h4 className="text-xs font-bold text-gray-800">{adminStudentTour[step].label[lang]}</h4>
        <Button type="button" size="icon-sm" variant="ghost" aria-label={labels.close} onClick={onClose}>
          <X aria-hidden="true" />
        </Button>
      </div>
      <div ref={viewport} hidden={status !== "ready"} className="relative max-h-[50dvh] w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-500">
        <div ref={screen} inert className={`${styles.screen} absolute top-0 origin-top-left [&_iframe]:!max-w-none`} />
      </div>
      {cursor && createPortal(
        <Pointer aria-hidden="true" className={styles.hand} fill="white" strokeWidth={1.75} />,
        cursor,
      )}
      {status === "loading" && <p role="status" className="py-2 text-sm text-gray-600">{labels.loading}</p>}
      {status === "error" && (
        <div className="flex flex-wrap items-center gap-2">
          <p role="status" className="text-sm text-gray-700">{labels.error}</p>
          <Button type="button" size="sm" variant="outline" onClick={() => { setStatus("loading"); setAttempt(attempt + 1); }}>{labels.retry}</Button>
        </div>
      )}
      {status === "ready" && (
        <>
          <p
            role="status"
            aria-atomic="true"
            lang={lang === "ml" ? "ml" : "en"}
            className="mt-1 flex min-h-14 items-center justify-center rounded-lg bg-gray-900 px-3 py-2 text-center text-sm leading-snug text-white"
          >
            {subtitles[subtitleIndex]?.[lang]}
          </p>
          <Button type="button" size="sm" variant="outline" onClick={togglePlayback} className="mt-2 gap-2">
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            {playing ? labels.pause : labels.play}
          </Button>
        </>
      )}
    </section>
  );
}
