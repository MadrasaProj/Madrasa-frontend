import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Captions, CaptionsOff, Check, Ellipsis, Pause, Play, Pointer, SkipBack, SkipForward, X } from "lucide-react";
import { Replayer } from "@rrweb/replay";
import { EventType, IncrementalSource, MouseInteractions, ReplayerEvents, type eventWithTime, type mousePosition } from "@rrweb/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import styles from "./DemoPlayer.module.css";

export type TourLanguage = "ml" | "eng";
export type TourText = Record<TourLanguage, string>;

export type DemoSubtitle = TourText & {
  /** Milliseconds from the start of the chapter in the original rrweb recording. */
  atMs: number;
};

export type DemoSource = {
  recordingUrl: string;
  chapterId: string;
  subtitles: readonly DemoSubtitle[];
};

type Chapter = { start: number; end: number };

type Recording = {
  viewport: { width: number; height: number };
  chapters: Record<string, Chapter | undefined>;
  events: eventWithTime[];
};

const approachAndHoldMs = 850;
const pressWindowMs = 200;
const subtitleLeadMs = 1400;
const finalHoldMs = 1100;
const subtitleEvent = "tour-demo-subtitle";
const targetEvent = "tour-demo-target";

type GuidedTarget = { id: number; point?: { x: number; y: number }; resumeAt: number };

function prepareChapter(recording: Recording, chapter: Chapter, subtitles: readonly DemoSubtitle[]) {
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

  const focusTargets = new Map<number, number>();
  if (approaches.size === 0) {
    // A typing-only clip can still invite the viewer to select the recorded input.
    events.forEach((event, index) => {
      if (event.timestamp < chapterStart || event.type !== EventType.IncrementalSnapshot) return;
      const focus = event.data;
      if (focus.source === IncrementalSource.MouseInteraction && focus.type === MouseInteractions.Focus && focus.id >= 0) {
        focusTargets.set(index, focus.id);
      }
    });
  }

  const pacedEvents: eventWithTime[] = [];
  const targets: GuidedTarget[] = [];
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
    const targetId = approach?.id ?? focusTargets.get(index);
    if (targetId !== undefined) {
      const pressAt = event.timestamp + delay;
      pacedEvents.push({
        type: EventType.Custom,
        data: { tag: targetEvent, payload: targets.length },
        timestamp: pressAt - 1,
      });
      targets.push({ id: targetId, point: approach, resumeAt: pressAt - origin });
    }
    pacedEvents.push({ ...event, timestamp: event.timestamp + delay });
  }
  const end = chapterEnd + delay + finalHoldMs;
  pacedEvents.push({
    type: EventType.Custom,
    data: { tag: "tour-demo-end", payload: null },
    timestamp: end,
  });
  return { events: pacedEvents, targets, start: chapter.start, end: end - origin };
}

const copy = {
  ml: {
    play: "പ്ലേ ചെയ്യുക",
    pause: "താൽക്കാലികമായി നിർത്തുക",
    close: "വീഡിയോ അടയ്ക്കുക",
    options: "പ്ലേബാക്ക് ഓപ്ഷനുകൾ",
    steps: "മൊഡ്യൂളിലെ ഘട്ടങ്ങൾ",
    previous: "മുമ്പത്തെ ഘട്ടം",
    next: "അടുത്ത ഘട്ടം",
    completed: "പൂർത്തിയായി",
    playing: "പ്ലേ ചെയ്യുന്നു",
    clickAlong: "ക്ലിക്ക് ചെയ്ത് പഠിക്കാം",
    transcript: "വീഡിയോയുടെ എഴുത്തുരൂപം",
    showTranscript: "എഴുത്തുരൂപം കാണിക്കുക",
    hideTranscript: "എഴുത്തുരൂപം മറയ്ക്കുക",
    tapTarget: "തുടരാൻ ഹൈലൈറ്റ് ചെയ്ത ഭാഗത്ത് അമർത്തൂ.",
    activateTarget: "ഹൈലൈറ്റ് ചെയ്ത ഭാഗത്ത് അമർത്തുക",
    loading: "വീഡിയോ ലോഡ് ചെയ്യുന്നു…",
    error: "വീഡിയോ ലോഡ് ചെയ്യാനായില്ല.",
    retry: "വീണ്ടും ശ്രമിക്കുക",
  },
  eng: {
    play: "Play",
    pause: "Pause",
    close: "Close demo",
    options: "Playback options",
    steps: "Module steps",
    previous: "Previous step",
    next: "Next step",
    completed: "Completed",
    playing: "Playing",
    clickAlong: "Click along",
    transcript: "Transcript",
    showTranscript: "Show transcript",
    hideTranscript: "Hide transcript",
    tapTarget: "Tap the highlighted spot to continue.",
    activateTarget: "Activate highlighted target",
    loading: "Loading replay…",
    error: "The replay couldn’t load.",
    retry: "Retry",
  },
};

type DemoStep = {
  id: string;
  label: TourText;
  demo: DemoSource;
};

type DemoPlayerProps = {
  step: DemoStep;
  steps: readonly DemoStep[];
  completedSteps: ReadonlySet<string>;
  onStepChange: (stepId: string) => void;
  lang: TourLanguage;
  onClose?: () => void;
};

const stepButtonClass = "flex h-[30px] w-full items-center gap-2 whitespace-nowrap border-r border-primary-100 px-3 text-left text-xs font-medium leading-snug focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary-950";
const controlButtonClass = "size-8 lg:size-11";

export default function DemoPlayer(props: DemoPlayerProps) {
  const { step, lang, onClose, onStepChange } = props;
  const { recordingUrl, chapterId } = step.demo;
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(true);
  const [playOnLoad, setPlayOnLoad] = useState(true);

  useEffect(() => {
    if (!onClose) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    document.addEventListener("keydown", onEscape, true);
    return () => document.removeEventListener("keydown", onEscape, true);
  }, [onClose]);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose?.(); }}>
      <DialogContent
        aria-label={step.label[lang]}
        className="inset-0 h-dvh w-full max-w-none translate-x-0 translate-y-0 rounded-none shadow-none"
      >
        <DemoPlayback
          key={JSON.stringify([step.id, recordingUrl, chapterId])}
          {...props}
          optionsOpen={optionsOpen}
          onToggleOptions={() => setOptionsOpen((open) => !open)}
          transcriptOpen={transcriptOpen}
          onToggleTranscript={() => setTranscriptOpen((open) => !open)}
          playOnLoad={playOnLoad}
          onNavigate={(id, play) => {
            if (id === step.id) return;
            setPlayOnLoad(play);
            onStepChange(id);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function DemoPlayback({
  step,
  steps,
  completedSteps,
  lang,
  onClose,
  optionsOpen,
  onToggleOptions,
  transcriptOpen,
  onToggleTranscript,
  playOnLoad,
  onNavigate,
}: Omit<DemoPlayerProps, "onStepChange"> & {
  optionsOpen: boolean;
  onToggleOptions: () => void;
  transcriptOpen: boolean;
  onToggleTranscript: () => void;
  playOnLoad: boolean;
  onNavigate: (stepId: string, play: boolean) => void;
}) {
  const labels = copy[lang];
  const { recordingUrl, chapterId, subtitles } = step.demo;
  const activeStepIndex = steps.findIndex(({ id }) => id === step.id);
  const previousStep = steps[activeStepIndex - 1];
  const nextStep = steps[activeStepIndex + 1];
  const viewport = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const stepStrip = useRef<HTMLOListElement>(null);
  const transcript = useRef<HTMLOListElement>(null);
  const transcriptId = useId();
  const focusActiveCard = useRef(optionsOpen);
  const hotspot = useRef<HTMLButtonElement>(null);
  const player = useRef<Replayer | null>(null);
  const timeline = useRef<ReturnType<typeof prepareChapter> | null>(null);
  const position = useRef(0);
  const guideEnabled = useRef(false);
  const [cursor, setCursor] = useState<HTMLElement | null>(null);
  const [subtitleIndex, setSubtitleIndex] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [playing, setPlaying] = useState(false);
  const [guided, setGuided] = useState(false);
  const [waitingTarget, setWaitingTarget] = useState<{ x: number; y: number } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const subtitle = subtitles[subtitleIndex]?.[lang];
  const transcriptVisible = transcriptOpen && subtitles.length > 0;
  const transcriptToggleLabel = transcriptVisible ? labels.hideTranscript : labels.showTranscript;
  const overlaySubtitle = optionsOpen ? undefined : subtitle;

  useEffect(() => {
    const root = screen.current;
    const container = viewport.current;
    if (!root || !container) return;

    const controller = new AbortController();
    let replayer: Replayer | undefined;
    let observer: ResizeObserver | undefined;
    async function load() {
      const response = await fetch(recordingUrl, { signal: controller.signal });
      if (!response.ok) throw new Error("Could not load the recording");
      const recording: Recording = await response.json();
      if (controller.signal.aborted || !root || !container) return;

      const chapter = recording.chapters[chapterId];
      if (!chapter || recording.events.length === 0) throw new Error("The recording chapter is missing");
      const { width, height } = recording.viewport;
      const prepared = prepareChapter(recording, chapter, subtitles);

      root.style.width = `${width}px`;
      root.style.height = `${height}px`;
      const resize = () => {
        const scale = Math.min(container.clientWidth / width, container.clientHeight / height);
        if (!scale) return;
        container.style.setProperty("--demo-frame-width", `${width * scale}px`);
        container.style.setProperty("--demo-frame-height", `${height * scale}px`);
        root.style.transform = `scale(${scale})`;
        root.style.setProperty("--demo-inverse-scale", String(1 / scale));
      };
      observer = new ResizeObserver(resize);
      observer.observe(container);
      resize();

      replayer = new Replayer(prepared.events, {
        root,
        mouseTail: false,
        showWarning: false,
        triggerFocus: false,
        plugins: [{
          handler(event, isSync, { replayer: replay }) {
            if (isSync || event.type !== EventType.Custom || typeof event.data.payload !== "number") return;
            const index = event.data.payload;
            if (event.data.tag === subtitleEvent) {
              setSubtitleIndex(index);
            }
            if (event.data.tag === targetEvent && guideEnabled.current) {
              const target = prepared.targets[index];
              const node = replay.getMirror().getNode(target.id);
              const bounds = node?.nodeType === Node.ELEMENT_NODE ? (node as Element).getBoundingClientRect() : undefined;
              const point = target.point ?? (bounds && { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 });
              if (!point) return;
              replay.pause();
              position.current = target.resumeAt;
              setPlaying(false);
              setWaitingTarget({
                x: Math.min(width, Math.max(0, point.x)),
                y: Math.min(height, Math.max(0, point.y)),
              });
            }
          },
        }],
      });
      replayer.wrapper.inert = true;
      player.current = replayer;
      timeline.current = prepared;
      position.current = prepared.start;
      replayer.on(ReplayerEvents.Finish, () => {
        position.current = prepared.end;
        setPlaying(false);
      });
      setCursor(replayer.wrapper.querySelector<HTMLElement>(".replayer-mouse"));
      setStatus("ready");
      if (playOnLoad) {
        replayer.play(prepared.start);
        setPlaying(true);
      } else {
        replayer.pause(prepared.start);
      }
    }

    load().catch(() => {
      if (!controller.signal.aborted) setStatus("error");
    });

    return () => {
      controller.abort();
      observer?.disconnect();
      replayer?.destroy();
      player.current = null;
      timeline.current = null;
    };
  }, [attempt, recordingUrl, chapterId, subtitles, playOnLoad]);

  useEffect(() => {
    const strip = stepStrip.current;
    const activeItem = strip?.children[activeStepIndex];
    if (activeItem instanceof HTMLElement && strip) {
      const left = activeItem.offsetLeft - (strip.clientWidth - activeItem.offsetWidth) / 2;
      strip.scrollTo({
        left,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
      if (focusActiveCard.current) {
        focusActiveCard.current = false;
        activeItem.querySelector("button")?.focus({ preventScroll: true });
      }
    }
  }, [optionsOpen, activeStepIndex]);

  useEffect(() => {
    const list = transcript.current;
    const activeLine = list?.children[subtitleIndex];
    if (list && activeLine instanceof HTMLElement && transcriptVisible) {
      list.scrollTop = activeLine.offsetTop - (list.clientHeight - activeLine.offsetHeight) / 2;
    }
  }, [optionsOpen, subtitleIndex, transcriptVisible]);

  useEffect(() => {
    if (waitingTarget) hotspot.current?.focus({ preventScroll: true });
  }, [waitingTarget]);

  const playFromPosition = () => {
    const replayer = player.current;
    const prepared = timeline.current;
    if (!replayer || !prepared) return;
    if (position.current >= prepared.end) {
      position.current = prepared.start;
      setSubtitleIndex(0);
    }
    setWaitingTarget(null);
    replayer.play(position.current);
    setPlaying(true);
  };

  const togglePlayback = () => {
    const replayer = player.current;
    if (!replayer) return;
    if (playing) {
      position.current = replayer.getCurrentTime();
      replayer.pause();
      setPlaying(false);
    } else if (!waitingTarget) {
      playFromPosition();
    }
  };

  const toggleGuided = () => {
    const enabled = !guideEnabled.current;
    guideEnabled.current = enabled;
    setGuided(enabled);
    if (enabled && !playing) playFromPosition();
    if (!enabled) setWaitingTarget(null);
  };

  const navigate = (item: DemoStep) => onNavigate(item.id, playing || waitingTarget !== null);

  return (
    <section
      aria-label={step.label[lang]}
      lang={lang === "ml" ? "ml" : "en"}
      className={cn("relative grid h-full min-h-0 overflow-hidden", optionsOpen
        ? "grid-rows-[minmax(0,1fr)_180px] bg-linear-to-br from-[#e6f1d9] via-[#faf7ed] to-[#dbeaf2] pb-[env(safe-area-inset-bottom)] lg:grid-cols-2 lg:grid-rows-1 lg:pb-0"
        : "grid-rows-[minmax(0,1fr)]")}
    >
      <div className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-30 flex gap-2">
        <Button
          type="button"
          size="icon"
          variant="outline"
          aria-label={labels.options}
          aria-expanded={optionsOpen}
          className="rounded-full bg-white/95 text-primary-950 shadow-md"
          onClick={onToggleOptions}
        >
          <Ellipsis aria-hidden="true" className="size-5" />
        </Button>
        {onClose && (
          <Button type="button" size="icon" variant="outline" aria-label={labels.close} className="rounded-full bg-white/95 text-primary-950 shadow-md" onClick={onClose}>
            <X aria-hidden="true" className="size-5" />
          </Button>
        )}
      </div>

      <div className="flex min-h-0 min-w-0 flex-col  p-3 sm:p-4 lg:p-6">
        <div ref={viewport} className="relative grid min-h-0 flex-1 place-items-center">
          <div
            data-slot="demo-frame"
            className={cn("relative isolate h-[var(--demo-frame-height)] w-[var(--demo-frame-width)] overflow-hidden rounded-2xl bg-white shadow-[0_10px_28px_-9px_#243f3a66] ring-5 ring-white sm:rounded-3xl", status !== "ready" && "invisible")}
          >
            <div ref={screen} className={`${styles.screen} absolute top-0 left-0 origin-top-left [&_iframe]:!max-w-none`}>
              {waitingTarget && (
                <button
                  ref={hotspot}
                  type="button"
                  aria-label={labels.activateTarget}
                  className={styles.hotspot}
                  style={{ left: waitingTarget.x, top: waitingTarget.y }}
                  onClick={playFromPosition}
                />
              )}
            </div>
          </div>
          {cursor && createPortal(
            <Pointer aria-hidden="true" className={styles.hand} fill="white" strokeWidth={1.75} />,
            cursor,
          )}
          {status === "loading" && <p role="status" className="absolute inset-0 grid place-items-center text-sm text-gray-700">{labels.loading}</p>}
          {status === "error" && (
            <div className="absolute inset-0 grid place-content-center justify-items-center gap-2 px-6 text-center">
              <p role="status" className="text-sm text-gray-700">{labels.error}</p>
              <Button type="button" size="sm" variant="outline" onClick={() => { setStatus("loading"); setAttempt(attempt + 1); }}>{labels.retry}</Button>
            </div>
          )}
          {status === "ready" && !optionsOpen && !playing && !waitingTarget && (
            <Button
              type="button"
              size="icon-lg"
              aria-label={labels.play}
              onClick={togglePlayback}
              className="absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-lg"
            >
              <Play aria-hidden="true" className="size-5" />
            </Button>
          )}
          {status === "ready" && (overlaySubtitle || waitingTarget) && (
            <div
              role="status"
              aria-atomic="true"
              className="pointer-events-none absolute inset-x-3 top-[max(3.75rem,calc(env(safe-area-inset-top)+3rem))] z-20 flex flex-col items-center gap-1.5 text-center text-sm leading-snug text-white lg:top-4"
            >
              {overlaySubtitle && <span className="max-w-lg rounded-sm bg-black px-2 py-1">{overlaySubtitle}</span>}
              {waitingTarget && <span className="max-w-lg rounded-sm bg-black px-2 py-1">{labels.tapTarget}</span>}
            </div>
          )}
        </div>
      </div>

      {optionsOpen && (
        <aside aria-label={labels.options} className="min-h-0 min-w-0   lg:pt-20 lg:pb-4">
          <div className="mx-auto flex h-full w-full max-w-xl flex-col gap-1.5 lg:gap-3">
           <ol
              ref={transcript}
              id={transcriptId}
              aria-label={labels.transcript}
              tabIndex={0}
              hidden={!transcriptVisible}
              className="relative mx-2 min-h-0   "
            >
              {subtitles.map((line, index) => (
                index === subtitleIndex&&<li key={index} aria-current={index === subtitleIndex ? true : undefined} className="px-2.5 py-1 text-sm text-center  aria-current:font-medium aria-current:text-primary-950 lg:px-3 lg:py-2">
                  {line[lang]}
                </li>
              ))}
            </ol>
           
            <div className="grid shrink-0 grid-cols-[1fr_auto_1fr] mt-[40px] items-center px-2 lg:px-4">
              <Button
                type="button"
                size="icon-sm"
                className={cn(controlButtonClass, "justify-self-start")}
                variant={transcriptVisible ? "default" : "outline"}
                aria-label={transcriptToggleLabel}
                title={transcriptToggleLabel}
                aria-expanded={transcriptVisible}
                aria-controls={transcriptId}
                disabled={subtitles.length === 0}
                onClick={onToggleTranscript}
              >
                {transcriptVisible ? <Captions aria-hidden="true" /> : <CaptionsOff aria-hidden="true" />}
              </Button>
              <div className="flex items-center gap-1.5 lg:gap-2.5">
                <Button type="button" size="icon-sm" className={controlButtonClass} variant="outline" aria-label={labels.previous} disabled={!previousStep} onClick={() => previousStep && navigate(previousStep)}>
                  <SkipBack aria-hidden="true" />
                </Button>
                <Button type="button" size="icon-sm" className={controlButtonClass} aria-label={playing ? labels.pause : labels.play} disabled={status !== "ready" || waitingTarget !== null} onClick={togglePlayback}>
                  {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                </Button>
                <Button type="button" size="icon-sm" className={controlButtonClass} variant="outline" aria-label={labels.next} disabled={!nextStep} onClick={() => nextStep && navigate(nextStep)}>
                  <SkipForward aria-hidden="true" />
                </Button>
              </div>
              <Button type="button" size="icon-sm" className={cn(controlButtonClass, "justify-self-end")} variant={guided ? "default" : "outline"} aria-label={labels.clickAlong} title={labels.clickAlong} aria-pressed={guided} disabled={status !== "ready" || !timeline.current?.targets.length} onClick={toggleGuided}>
                <Pointer aria-hidden="true" />
              </Button>
            </div>

            {steps.length > 0 && (
              <div className="relative shrink-0 mt-3">
                <ol
                  ref={stepStrip}
                  aria-label={labels.steps}
                  className="relative flex snap-x snap-proximity scroll-px-3 overflow-x-auto overscroll-x-contain border-y border-primary-100 bg-primary-50 px-3 [scrollbar-width:none] lg:[scrollbar-width:thin]"
                >
                  {steps.map((item, index) => {
                    const active = index === activeStepIndex;
                    const done = completedSteps.has(item.id);
                    const stateClass = active ? "bg-primary-700 text-white" : "text-primary-950 hover:bg-primary-100";
                    return (
                      <li key={item.id} className="min-w-40 shrink-0 snap-center sm:min-w-48">
                        <button type="button" aria-current={active ? "step" : undefined} className={cn(stepButtonClass, stateClass)} onClick={() => navigate(item)}>
                          <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center">
                            {active && playing ? <Play className="size-4 fill-current" /> : done ? <Check className="size-4" /> : index + 1}
                          </span>
                          <span>
                            {item.label[lang]}
                            {active && playing && <span className="sr-only"> · {labels.playing}</span>}
                            {done && <span className="sr-only"> · {labels.completed}</span>}
                          </span>
                          {active && playing && done && <Check aria-hidden="true" className="size-3.5 shrink-0" />}
                        </button>
                      </li>
                    );
                  })}
                </ol>
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-px left-0 w-3 bg-linear-to-r from-white to-transparent" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-px right-0 w-3 bg-linear-to-l from-white to-transparent" />
              </div>
            )}

            
            {/* {transcriptVisible && status === "ready" && <span role="status" className="sr-only">{subtitle}</span>} */}
          </div>
        </aside>
      )}
    </section>
  );
}
