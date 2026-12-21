import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Captions, CaptionsOff, Check, ChevronDown, Ellipsis, Languages, Pause, Play, Pointer, SkipBack, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import { Replayer } from "@rrweb/replay";
import { EventType, IncrementalSource, MouseInteractions, NodeType, ReplayerEvents, type eventWithTime, type mousePosition, type serializedNodeWithId } from "@rrweb/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ResponsivePopover } from "@/components/ui/responsivePopover";
import { cn } from "@/lib/utils";
import styles from "./DemoPlayer.module.css";

export type TourLanguage = "ml" | "eng";
export type TourText = Record<TourLanguage, string>;

export type DemoSubtitle = TourText & {
  /** Milliseconds from the start of the chapter in the original rrweb recording. */
  atMs: number;
};

export type DemoNarrationCue = {
  /** Start and end in seconds within the chapter's narration file. */
  start: number;
  end: number;
};

type DemoNarration = {
  url: string;
  cues: readonly DemoNarrationCue[];
};

export type DemoSource = {
  recordingUrl: string;
  chapterId: string;
  subtitles: readonly DemoSubtitle[];
  narration?: Partial<Record<TourLanguage, DemoNarration>>;
};

type Chapter = { start: number; end: number };

type Recording = {
  viewport: { width: number; height: number };
  chapters: Record<string, Chapter | undefined>;
  events: eventWithTime[];
};

const stepTitleDurationMs = 3000;
const approachAndHoldMs = 850;
const pressWindowMs = 200;
const subtitleLeadMs = 1400;
const narrationGapMs = 2000;
const finalHoldMs = 1100;
const typingHoldMs = 650;
const typingCharacterMs = 90;
const subtitleEvent = "tour-demo-subtitle";
const targetEvent = "tour-demo-target";

type GuidedTarget = { id: number; point?: { x: number; y: number }; resumeAt: number };
type TypingRun = { id: number; firstIndex: number; lastIndex: number };

const textInputTypes = new Set(["text", "search", "email", "tel", "url", "password", "number"]);

function findTypingRuns(events: readonly eventWithTime[], chapterStart: number) {
  const textBoxes = new Map<number, string>();
  const runs: TypingRun[] = [];
  const previousValues = new Map<number, string>();
  let focusedId: number | undefined;
  let currentRun: TypingRun | undefined;

  function registerTextBoxes(node: serializedNodeWithId) {
    if (node.type === NodeType.Element) {
      const isTextBox = node.tagName === "textarea" ||
        (node.tagName === "input" && textInputTypes.has(String(node.attributes.type ?? "text").toLowerCase()));
      if (isTextBox) textBoxes.set(node.id, String(node.attributes.value ?? ""));
    }
    if ("childNodes" in node) node.childNodes.forEach(registerTextBoxes);
  }

  for (const [index, event] of events.entries()) {
    if (event.type === EventType.FullSnapshot) {
      textBoxes.clear();
      registerTextBoxes(event.data.node);
      focusedId = undefined;
      currentRun = undefined;
    }
    if (event.type !== EventType.IncrementalSnapshot) continue;

    const data = event.data;
    if (data.source === IncrementalSource.Mutation) {
      for (const added of data.adds) registerTextBoxes(added.node);
    }
    if (data.source === IncrementalSource.MouseInteraction) {
      if (data.type === MouseInteractions.Focus && focusedId !== data.id) {
        focusedId = data.id;
        currentRun = undefined;
      } else if (data.type === MouseInteractions.Blur && focusedId === data.id) {
        focusedId = undefined;
        currentRun = undefined;
      }
    }
    if (data.source !== IncrementalSource.Input) continue;
    const previousValue = textBoxes.get(data.id);
    if (previousValue === undefined) continue;
    textBoxes.set(data.id, data.text);
    if (
      event.timestamp < chapterStart ||
      previousValue === data.text ||
      (data.id !== focusedId && data.userTriggered !== true)
    ) continue;

    // Track initialization values too, but animate only recorded user input.
    previousValues.set(index, previousValue);
    if (currentRun?.id !== data.id) {
      currentRun = { id: data.id, firstIndex: index, lastIndex: index };
      runs.push(currentRun);
    } else {
      currentRun.lastIndex = index;
    }
  }

  return { runs, previousValues };
}

function typingFrames(previous: string, next: string) {
  const before = Array.from(previous);
  const after = Array.from(next);
  let prefix = 0;
  while (prefix < before.length && prefix < after.length && before[prefix] === after[prefix]) {
    prefix += 1;
  }

  let suffix = 0;
  while (
    suffix < before.length - prefix &&
    suffix < after.length - prefix &&
    before[before.length - suffix - 1] === after[after.length - suffix - 1]
  ) {
    suffix += 1;
  }

  const head = after.slice(0, prefix).join("");
  const tail = after.slice(after.length - suffix).join("");
  const removed = before.slice(prefix, before.length - suffix);
  const inserted = after.slice(prefix, after.length - suffix);
  const frames: string[] = [];

  for (let length = removed.length - 1; length >= 0; length -= 1) {
    frames.push(head + removed.slice(0, length).join("") + tail);
  }
  for (let length = 1; length <= inserted.length; length += 1) {
    frames.push(head + inserted.slice(0, length).join("") + tail);
  }

  return frames;
}

function typingHighlightEvent(id: number, phase: "approach" | "active" | null, timestamp: number): eventWithTime {
  return {
    type: EventType.IncrementalSnapshot,
    data: {
      source: IncrementalSource.Mutation,
      adds: [],
      removes: [],
      texts: [],
      attributes: [{ id, attributes: { "data-tour-typing": phase } }],
    },
    timestamp,
  };
}

function moveCursorToTextbox(replay: Replayer, id: number) {
  const node = replay.getMirror().getNode(id);
  if (node?.nodeType !== Node.ELEMENT_NODE) return;
  const element = node as Element;
  if (!element.hasAttribute("data-tour-typing")) return;

  const cursor = replay.wrapper.querySelector<HTMLElement>(".replayer-mouse");
  if (!cursor) return;

  const bounds = element.getBoundingClientRect();
  let x = bounds.left + bounds.width / 2;
  let y = bounds.top + bounds.height / 2;

  // The cursor uses recording coordinates, including the position of nested frames.
  let frame = element.ownerDocument.defaultView?.frameElement;
  while (frame && frame !== replay.iframe) {
    const frameBounds = frame.getBoundingClientRect();
    x = frameBounds.left + x * (frameBounds.width / frame.clientWidth);
    y = frameBounds.top + y * (frameBounds.height / frame.clientHeight);
    frame = frame.ownerDocument.defaultView?.frameElement;
  }

  cursor.style.left = `${x}px`;
  cursor.style.top = `${y}px`;
}

function prepareChapter(recording: Recording, chapter: Chapter, subtitles: readonly DemoSubtitle[], narration?: DemoNarration) {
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

  const { runs: typingRuns, previousValues } = findTypingRuns(events, chapterStart);
  const typingStarts = new Map(typingRuns.map(({ firstIndex, id }) => [firstIndex, id]));
  const typingEnds = new Map(typingRuns.map(({ lastIndex, id }) => [lastIndex, id]));

  const pacedEvents: eventWithTime[] = [];
  const targets: GuidedTarget[] = [];
  const subtitleStarts: number[] = [];
  let delay = 0;
  let subtitleIndex = 0;
  let lastTypedAt = -Infinity;
  for (const [index, event] of events.entries()) {
    while (
      subtitleIndex < subtitles.length &&
      chapterStart + subtitles[subtitleIndex].atMs <= event.timestamp
    ) {
      const timestamp = chapterStart + subtitles[subtitleIndex].atMs + delay;
      subtitleStarts.push(timestamp - origin);
      pacedEvents.push({
        type: EventType.Custom,
        data: { tag: subtitleEvent, payload: subtitleIndex },
        timestamp,
      });
      const cue = narration?.cues[subtitleIndex];
      const narrationLeadMs = cue ? Math.ceil((cue.end - cue.start) * 1000) + narrationGapMs : 0;
      subtitleIndex += 1;
      delay += Math.max(subtitleLeadMs, narrationLeadMs);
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
    const typingStart = typingStarts.get(index);
    if (typingStart !== undefined) {
      // Give the replay cursor time to reach the textbox before any input is applied.
      pacedEvents.push(typingHighlightEvent(typingStart, "approach", event.timestamp + delay));
      delay += approachAndHoldMs;
      pacedEvents.push(typingHighlightEvent(typingStart, "active", event.timestamp + delay));
      lastTypedAt = -Infinity;
    }

    const previousValue = previousValues.get(index);
    if (
      previousValue !== undefined &&
      event.type === EventType.IncrementalSnapshot &&
      event.data.source === IncrementalSource.Input
    ) {
      // rrweb can report a complete fill as one input snapshot. Replay the
      // intermediate values before applying any recorded UI changes that follow.
      for (const text of typingFrames(previousValue, event.data.text)) {
        const timestamp = Math.max(event.timestamp + delay, lastTypedAt + typingCharacterMs);
        delay = timestamp - event.timestamp;
        pacedEvents.push({ ...event, data: { ...event.data, text }, timestamp });
        lastTypedAt = timestamp;
      }
    } else {
      pacedEvents.push({ ...event, timestamp: event.timestamp + delay });
    }
    const typingEnd = typingEnds.get(index);
    if (typingEnd !== undefined) {
      // Rapid fills still need enough screen time to show which field was typed into.
      delay += typingHoldMs;
      pacedEvents.push(typingHighlightEvent(typingEnd, null, event.timestamp + delay));
    }
  }
  const end = chapterEnd + delay + finalHoldMs;
  pacedEvents.push({
    type: EventType.Custom,
    data: { tag: "tour-demo-end", payload: null },
    timestamp: end,
  });
  return { events: pacedEvents, targets, subtitleStarts, start: chapter.start, end: end - origin };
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
    subtitles: "സബ്‌ടൈറ്റിലുകൾ",
    language: "ഭാഷ",
    narration: "ശബ്ദ വിവരണം",
    transcript: "വീഡിയോയുടെ എഴുത്തുരൂപം",
    showTranscript: "എഴുത്തുരൂപം കാണിക്കുക",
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
    subtitles: "Subtitles",
    language: "Language",
    narration: "Narration",
    transcript: "Transcript",
    showTranscript: "Show transcript",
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
  title: TourText;
  step: DemoStep;
  steps: readonly DemoStep[];
  completedSteps: ReadonlySet<string>;
  onStepChange: (stepId: string) => void;
  lang: TourLanguage;
  onLanguageChange: (lang: TourLanguage) => void;
  onClose?: () => void;
};

const stepButtonClass = "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium leading-snug focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary-800";
const controlButtonClass = "size-7 rounded-full border-0 bg-transparent text-gray-700 shadow-none hover:bg-primary-100/60 hover:text-primary-950 focus-visible:ring-primary-300";
const languageOptions = { eng: "English", ml: "മലയാളം" } satisfies TourText;

export default function DemoPlayer(props: DemoPlayerProps) {
  const { title, step, lang, onClose, onStepChange, onLanguageChange } = props;
  const { recordingUrl, chapterId } = step.demo;
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [narrationEnabled, setNarrationEnabled] = useState(true);
  const [showTranscripts, setShowTranscripts] = useState(false);
  const [playOnLoad, setPlayOnLoad] = useState(true);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose?.(); }}>
      <DialogContent
        aria-label={title[lang]}
        className="inset-0 h-dvh w-full max-w-none translate-x-0 translate-y-0 rounded-none bg-[#f7f8f4] shadow-none"
      >
        <DemoPlayback
          key={JSON.stringify([step.id, recordingUrl, chapterId, lang])}
          {...props}
          onLanguageChange={(language, play) => {
            if (language === lang) return;
            setPlayOnLoad(play);
            onLanguageChange(language);
          }}
          showSubtitles={showSubtitles}
          onShowSubtitlesChange={setShowSubtitles}
          narrationEnabled={narrationEnabled}
          onNarrationEnabledChange={setNarrationEnabled}
          showTranscripts={showTranscripts}
          onShowTranscriptsChange={setShowTranscripts}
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
  title,
  step,
  steps,
  completedSteps,
  lang,
  onLanguageChange,
  onClose,
  showSubtitles,
  onShowSubtitlesChange,
  narrationEnabled,
  onNarrationEnabledChange,
  showTranscripts,
  onShowTranscriptsChange,
  playOnLoad,
  onNavigate,
}: Omit<DemoPlayerProps, "onStepChange" | "onLanguageChange"> & {
  onLanguageChange: (lang: TourLanguage, play: boolean) => void;
  showSubtitles: boolean;
  onShowSubtitlesChange: (show: boolean) => void;
  narrationEnabled: boolean;
  onNarrationEnabledChange: (enabled: boolean) => void;
  showTranscripts: boolean;
  onShowTranscriptsChange: (show: boolean) => void;
  playOnLoad: boolean;
  onNavigate: (stepId: string, play: boolean) => void;
}) {
  const labels = copy[lang];
  const { recordingUrl, chapterId, subtitles } = step.demo;
  const narration = step.demo.narration?.[lang];
  const activeStepIndex = steps.findIndex(({ id }) => id === step.id);
  const previousStep = steps[activeStepIndex - 1];
  const nextStep = steps[activeStepIndex + 1];
  const viewport = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const optionsButton = useRef<HTMLButtonElement>(null);
  const optionsWasOpen = useRef(false);
  const languageButton = useRef<HTMLButtonElement>(null);
  const languageWasOpen = useRef(false);
  const hotspot = useRef<HTMLButtonElement>(null);
  const player = useRef<Replayer | null>(null);
  const narrationAudio = useRef<HTMLAudioElement>(null);
  const resumeNarration = useRef<(() => void) | null>(null);
  const timeline = useRef<ReturnType<typeof prepareChapter> | null>(null);
  const position = useRef(0);
  const guideEnabled = useRef(false);
  const titleFinished = useRef(false);
  const [showStepTitle, setShowStepTitle] = useState(true);
  const [cursor, setCursor] = useState<HTMLElement | null>(null);
  const [subtitleIndex, setSubtitleIndex] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [playing, setPlaying] = useState(false);
  const [guided, setGuided] = useState(false);
  const [waitingTarget, setWaitingTarget] = useState<{ x: number; y: number; captionAtTop: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const activeSubtitle = subtitles[subtitleIndex]?.[lang];

  const advanceAfterFinish = useEffectEvent(() => {
    setPlaying(false);
    if (nextStep) onNavigate(nextStep.id, true);
  });

  const disableBlockedNarration = useEffectEvent(() => onNarrationEnabledChange(false));

  useEffect(() => {
    const root = screen.current;
    const container = viewport.current;
    if (!root || !container) return;

    const controller = new AbortController();
    const audio = narrationAudio.current;
    let replayer: Replayer | undefined;
    let observer: ResizeObserver | undefined;
    let narrationTimer: number | undefined;
    let narrationEnd = 0;
    let activeCueIndex = -1;

    const stopNarration = () => {
      window.clearTimeout(narrationTimer);
      audio?.pause();
      activeCueIndex = -1;
    };

    const scheduleNarrationEnd = () => {
      window.clearTimeout(narrationTimer);
      if (!audio || audio.paused) return;
      const remaining = narrationEnd - audio.currentTime;
      if (remaining <= 0.015) stopNarration();
      else narrationTimer = window.setTimeout(scheduleNarrationEnd, remaining * 1000);
    };

    const playNarration = (index: number, elapsedMs = 0) => {
      const cue = narration?.cues[index];
      if (!audio || !cue || (activeCueIndex === index && !audio.paused)) return;
      stopNarration();
      const offset = cue.start + elapsedMs / 1000;
      if (offset >= cue.end) return;
      activeCueIndex = index;
      narrationEnd = cue.end;
      audio.currentTime = offset;
      void audio.play().catch((error: DOMException) => {
        if (!controller.signal.aborted && error.name === "NotAllowedError") disableBlockedNarration();
      });
    };

    audio?.addEventListener("playing", scheduleNarrationEnd);
    audio?.addEventListener("timeupdate", scheduleNarrationEnd);

    const startPlayback = () => {
      if (controller.signal.aborted || !titleFinished.current || !replayer || !playOnLoad) return;
      replayer.play(position.current);
      setPlaying(true);
    };

    const titleTimer = titleFinished.current ? undefined : window.setTimeout(() => {
      titleFinished.current = true;
      setShowStepTitle(false);
      startPlayback();
    }, stepTitleDurationMs);

    async function load() {
      const response = await fetch(recordingUrl, { signal: controller.signal });
      if (!response.ok) throw new Error("Could not load the recording");
      const recording: Recording = await response.json();
      if (controller.signal.aborted || !root || !container) return;

      const chapter = recording.chapters[chapterId];
      if (!chapter || recording.events.length === 0) throw new Error("The recording chapter is missing");
      const { width, height } = recording.viewport;
      const prepared = prepareChapter(recording, chapter, subtitles, narration);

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

      let typingTargetId: number | undefined;
      replayer = new Replayer(prepared.events, {
        root,
        mouseTail: false,
        showWarning: false,
        triggerFocus: false,
        insertStyleRules: [
          '[data-tour-typing="active"] { outline: 3px solid #65a30d !important; outline-offset: -2px !important; box-shadow: 0 0 0 4px #65a30d55 !important; }',
        ],
        plugins: [{
          handler(event, isSync, { replayer: replay }) {
            if (event.type === EventType.IncrementalSnapshot && event.data.source === IncrementalSource.Mutation) {
              const typingTarget = event.data.attributes.find(({ attributes }) => attributes["data-tour-typing"] !== undefined);
              if (typingTarget) {
                const phase = typingTarget.attributes["data-tour-typing"];
                typingTargetId = phase === null ? undefined : typingTarget.id;
                if (!isSync && phase === "approach") moveCursorToTextbox(replay, typingTarget.id);
              }
            }
            if (isSync || event.type !== EventType.Custom || typeof event.data.payload !== "number") return;
            const index = event.data.payload;
            if (event.data.tag === subtitleEvent) {
              setSubtitleIndex(index);
              playNarration(index);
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
                captionAtTop: point.y > height / 2,
              });
            }
          },
        }],
      });
      replayer.on(ReplayerEvents.Flush, () => {
        if (replayer && typingTargetId !== undefined) moveCursorToTextbox(replayer, typingTargetId);
      });
      replayer.wrapper.inert = true;
      player.current = replayer;
      timeline.current = prepared;
      position.current = prepared.start;
      replayer.on(ReplayerEvents.Finish, () => {
        if (controller.signal.aborted) return;
        stopNarration();
        position.current = prepared.end;
        advanceAfterFinish();
      });
      setCursor(replayer.wrapper.querySelector<HTMLElement>(".replayer-mouse"));
      // Prepare the opening frame while the step title is displayed.
      replayer.pause(prepared.start);
      const syncNarration = () => {
        if (!replayer || !narration) return;
        const at = replayer.getCurrentTime();
        const index = prepared.subtitleStarts.reduce((current, start, i) => start <= at ? i : current, -1);
        if (index >= 0) playNarration(index, at - prepared.subtitleStarts[index]);
      };
      resumeNarration.current = syncNarration;
      replayer.on(ReplayerEvents.Start, syncNarration);
      replayer.on(ReplayerEvents.Pause, stopNarration);
      replayer.on(ReplayerEvents.StallStart, stopNarration);
      replayer.on(ReplayerEvents.StallEnd, syncNarration);
      setStatus("ready");
      startPlayback();
    }

    load().catch(() => {
      if (!controller.signal.aborted) setStatus("error");
    });

    return () => {
      controller.abort();
      window.clearTimeout(titleTimer);
      stopNarration();
      audio?.removeEventListener("playing", scheduleNarrationEnd);
      audio?.removeEventListener("timeupdate", scheduleNarrationEnd);
      resumeNarration.current = null;
      observer?.disconnect();
      replayer?.destroy();
      player.current = null;
      timeline.current = null;
    };
  }, [attempt, recordingUrl, chapterId, subtitles, narration, playOnLoad]);

  useEffect(() => {
    if (waitingTarget && !optionsOpen) hotspot.current?.focus({ preventScroll: true });
  }, [waitingTarget, optionsOpen]);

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

  const navigate = (item: DemoStep) => onNavigate(item.id, playing || waitingTarget !== null || (showStepTitle && playOnLoad));

  const toggleNarration = () => {
    const enabled = !narrationEnabled;
    if (narrationAudio.current) narrationAudio.current.muted = !enabled;
    onNarrationEnabledChange(enabled);
    if (enabled && playing && narrationAudio.current?.paused) resumeNarration.current?.();
  };

  return (
    <section
      aria-label={title[lang]}
      lang={lang === "ml" ? "ml" : "en"}
      className="grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden bg-linear-to-b from-[#f1f5ed] via-[#f7f8f4] to-[#fafaf7] text-gray-900 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
    >
      {narration && <audio ref={narrationAudio} src={narration.url} preload="auto" muted={!narrationEnabled} />}
      <header className="mx-auto flex w-full max-w-lg items-center justify-between gap-4 px-4 py-2 sm:px-6">
        <h2 className="min-w-0 text-base font-semibold tracking-tight sm:text-lg">{title[lang]}</h2>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            ref={languageButton}
            type="button"
            size="sm"
            variant="ghost"
            className="gap-1.5 rounded-full text-gray-700 hover:bg-primary-100/60"
            aria-label={`${labels.language} · ${languageOptions[lang]}`}
            aria-haspopup="dialog"
            aria-expanded={languageOpen}
            onPointerDown={() => { languageWasOpen.current = languageOpen; }}
            onClick={(event) => setLanguageOpen(!(event.detail > 0 ? languageWasOpen.current : languageOpen))}
          >
            <Languages aria-hidden="true" className="size-4" />
            <span>{languageOptions[lang]}</span>
            <ChevronDown aria-hidden="true" className="size-3.5" />
          </Button>
          <ResponsivePopover
            open={languageOpen}
            onOpenChange={setLanguageOpen}
            title={labels.language}
            popoverAnchor={languageButton}
            compact
            className="border-primary-100 bg-white text-gray-900 md:w-44"
          >
            <div className="space-y-1">
              {(["eng", "ml"] as const).map((language) => (
                <button
                  key={language}
                  type="button"
                  lang={language === "ml" ? "ml" : "en"}
                  aria-pressed={language === lang}
                  className={cn(stepButtonClass, language === lang ? "bg-primary-50 text-primary-950" : "text-gray-700 hover:bg-gray-50")}
                  onClick={() => {
                    setLanguageOpen(false);
                    onLanguageChange(language, playing || waitingTarget !== null || (showStepTitle && playOnLoad));
                  }}
                >
                  <span className="flex-1">{languageOptions[language]}</span>
                  {language === lang && <Check aria-hidden="true" className="size-4" />}
                </button>
              ))}
            </div>
          </ResponsivePopover>
          {onClose && (
            <button type="button" aria-label={labels.close} onClick={onClose}>
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>
      </header>

      <div className="flex min-h-0 min-w-0 flex-col px-3 py-1 sm:px-6">
        <div ref={viewport} className="relative grid min-h-0 flex-1 place-items-center">
          <div
            data-slot="demo-frame"
            className={cn(
              "relative isolate h-[var(--demo-frame-height)] w-[var(--demo-frame-width)] overflow-hidden rounded-xl bg-white ring-1 ring-primary-950/10 shadow-[0_12px_36px_-12px_#20382026] sm:rounded-2xl",
              status !== "ready" || showStepTitle ? "invisible" : styles.stepReplayReveal,
            )}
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
            <div
              role="status"
              aria-atomic="true"
              className={cn(
                "pointer-events-none absolute inset-x-2 z-10 flex justify-center text-center",
                waitingTarget?.captionAtTop ? "top-[12%]" : "bottom-[22%]",
              )}
            >
              {showSubtitles && activeSubtitle && (
                <p className="max-w-md text-xs font-semibold leading-[1.65] text-white sm:text-sm">
                  <span className="box-decoration-clone bg-black/80 px-1.5 py-0.5">
                    {activeSubtitle}
                  </span>
                </p>
              )}
            </div>
          </div>
          {cursor && createPortal(
            <Pointer aria-hidden="true" className={styles.hand} fill="white" strokeWidth={1.75} />,
            cursor,
          )}
          {showStepTitle && (
            <div data-slot="demo-step-title" className="absolute inset-0 z-30 grid place-items-center px-6">
              <h3
                className={cn(styles.stepTitleMotion, "max-w-md text-balance text-center text-3xl font-semibold leading-tight tracking-tight text-primary-950 sm:text-4xl")}
                style={{ animationDuration: `${stepTitleDurationMs}ms` }}
              >
                {step.label[lang]}
              </h3>
            </div>
          )}
          {!showStepTitle && status === "loading" && <p role="status" className="absolute inset-0 grid place-items-center text-sm text-gray-600">{labels.loading}</p>}
          {!showStepTitle && status === "error" && (
            <div className="absolute inset-0 grid place-content-center justify-items-center gap-2 px-6 text-center">
              <p role="status" className="text-sm text-gray-700">{labels.error}</p>
              <Button type="button" size="sm" variant="outline" onClick={() => { setStatus("loading"); setAttempt(attempt + 1); }}>{labels.retry}</Button>
            </div>
          )}
          {!showStepTitle && status === "ready" && !playing && !waitingTarget && (
            <Button
              type="button"
              size="icon-lg"
              aria-label={labels.play}
              onClick={togglePlayback}
              className="absolute top-1/2 left-1/2 z-20 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/85 text-primary-950 shadow-lg ring-1 ring-primary-950/10 backdrop-blur-sm hover:bg-white"
            >
              <Play aria-hidden="true" className="ml-0.5 size-7 fill-current" />
            </Button>
          )}
        </div>
      </div>

      <footer className="mx-auto w-full max-w-lg px-4 pt-3 pb-2 sm:px-6">
        <div className={cn("flex items-baseline justify-between gap-3", showStepTitle && "invisible")}>
          <h3 className="min-w-0 text-sm font-semibold leading-snug sm:text-base">{step.label[lang]}</h3>
          <span className="shrink-0 text-xs tabular-nums text-gray-500" aria-label={labels.steps}>
            {activeStepIndex + 1} / {steps.length}
          </span>
        </div>
        {waitingTarget && (
          <p role="status" className="mt-1 text-sm font-medium leading-relaxed text-primary-900">{labels.tapTarget}</p>
        )}
        <div className="mt-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t border-gray-900/10 pt-1.5">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className={cn(controlButtonClass, "justify-self-start", guided && "bg-primary-100 text-primary-950 hover:bg-primary-200 hover:text-primary-950")}
            aria-label={labels.clickAlong}
            title={labels.clickAlong}
            aria-pressed={guided}
            disabled={showStepTitle || status !== "ready" || !timeline.current?.targets.length}
            onClick={toggleGuided}
          >
            <Pointer aria-hidden="true" className="size-4" />
          </Button>
          <div className="flex items-center gap-2 sm:gap-3">
            <Button type="button" size="icon" className={controlButtonClass} variant="ghost" aria-label={labels.previous} disabled={!previousStep} onClick={() => previousStep && navigate(previousStep)}>
              <SkipBack aria-hidden="true" className="size-4 fill-current" />
            </Button>
            <Button type="button" size="icon" className="size-8 rounded-full bg-primary-800 text-white shadow-none hover:bg-primary-900 focus-visible:ring-primary-300" aria-label={playing ? labels.pause : labels.play} disabled={showStepTitle || status !== "ready" || waitingTarget !== null} onClick={togglePlayback}>
              {playing ? <Pause aria-hidden="true" className="size-4 fill-current" /> : <Play aria-hidden="true" className="ml-0.5 size-4 fill-current" />}
            </Button>
            <Button type="button" size="icon" className={controlButtonClass} variant="ghost" aria-label={labels.next} disabled={!nextStep} onClick={() => nextStep && navigate(nextStep)}>
              <SkipForward aria-hidden="true" className="size-4 fill-current" />
            </Button>
          </div>
          <div className="flex items-center justify-self-end gap-1">
            {narration && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className={cn(controlButtonClass, narrationEnabled && "bg-primary-100 text-primary-950 hover:bg-primary-200")}
                aria-label={labels.narration}
                aria-pressed={narrationEnabled}
                title={labels.narration}
                onClick={toggleNarration}
              >
                {narrationEnabled ? <Volume2 aria-hidden="true" className="size-4" /> : <VolumeX aria-hidden="true" className="size-4" />}
              </Button>
            )}
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className={cn(controlButtonClass, showSubtitles && "bg-primary-100 text-primary-950 hover:bg-primary-200")}
              aria-label={labels.subtitles}
              title={labels.subtitles}
              aria-pressed={showSubtitles}
              onClick={() => onShowSubtitlesChange(!showSubtitles)}
            >
              {showSubtitles ? <Captions aria-hidden="true" className="size-4" /> : <CaptionsOff aria-hidden="true" className="size-4" />}
            </Button>
            <Button
              ref={optionsButton}
              type="button"
              size="icon"
              variant="ghost"
              className={controlButtonClass}
              aria-label={labels.options}
              title={labels.options}
              aria-haspopup="dialog"
              aria-expanded={optionsOpen}
              // The popover can dismiss on pointer down before the button's click fires.
              onPointerDown={() => { optionsWasOpen.current = optionsOpen; }}
              onClick={(event) => setOptionsOpen(!(event.detail > 0 ? optionsWasOpen.current : optionsOpen))}
            >
              <Ellipsis aria-hidden="true" className="size-5" />
            </Button>
          </div>
        </div>

        <ResponsivePopover
          open={optionsOpen}
          onOpenChange={setOptionsOpen}
          title={labels.steps}
          popoverAnchor={optionsButton}
          popoverSide="top"
          compact
          className="border-primary-100 bg-white text-gray-900 ring-primary-950/10 shadow-xl md:w-80 md:max-w-[calc(100vw-2rem)]"
          contentClassName="md:max-h-[min(70dvh,32rem)]"
        >
          <div className="px-1 pb-2 pt-1">
            <div className="mb-2 border-b border-gray-200 px-2 pb-3">
              <h3 className="mb-2 hidden text-sm font-semibold text-gray-900 md:block">{labels.steps}</h3>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={showTranscripts}
                  onChange={(event) => onShowTranscriptsChange(event.target.checked)}
                  className="size-4 accent-primary-700"
                />
                {labels.showTranscript}
              </label>
            </div>
            <ol aria-label={labels.steps} className="space-y-1">
              {steps.map((item, index) => {
                const active = index === activeStepIndex;
                const done = completedSteps.has(item.id);
                const stateClass = active ? "bg-primary-50 text-primary-950" : "text-gray-700 hover:bg-gray-50";
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={active ? "step" : undefined}
                      className={cn(stepButtonClass, stateClass)}
                      onClick={() => {
                        setOptionsOpen(false);
                        navigate(item);
                      }}
                    >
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
                    {showTranscripts && item.demo.subtitles.length > 0 && (
                      <ul aria-label={labels.transcript} className="ml-8 space-y-1 px-2 py-2 text-xs leading-relaxed text-gray-600">
                        {item.demo.subtitles.map((line, lineIndex) => (
                          <li key={lineIndex} aria-current={active && lineIndex === subtitleIndex ? true : undefined} className="aria-current:font-semibold aria-current:text-primary-950">
                            {line[lang]}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </ResponsivePopover>
      </footer>
    </section>
  );
}
