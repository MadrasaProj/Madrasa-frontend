import { lazy, Suspense, useEffect, useState } from "react";
import { ArrowRight, BookOpen, CirclePlay, Dot, X } from "lucide-react";
import { Link } from "react-router-dom";
import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { Button, buttonVariants } from "@/components/ui/button";
import { ResponsivePopover } from "@/components/ui/responsivePopover";
import { cn } from "@/lib/utils";
import type { DemoSource, TourLanguage, TourText } from "./DemoPlayer";
import styles from "./TourComponent.module.css";
import { startPracticeTour, stopPracticeTour, type PracticeStep } from "./practiceTour";

const DemoPlayer = lazy(() => import("./DemoPlayer"));

const copy = {
  ml: {
    progress: "നിങ്ങളുടെ പുരോഗതി",
    completed: "ഘട്ടങ്ങൾ പൂർത്തിയായി",
    watch: "വീഡിയോ കാണുക",
    loading: "വീഡിയോ ലോഡ് ചെയ്യുന്നു…",
    language: "ഗൈഡിന്റെ ഭാഷ",
    close: "അടയ്ക്കുക",
  },
  eng: {
    progress: "Your progress",
    completed: "steps completed",
    watch: "View demo",
    loading: "Loading replay…",
    language: "Guide language",
    close: "Close",
  },
};

const tourChartConfig = { progress: { label: "Progress", color: "var(--color-primary-600)" } } satisfies ChartConfig;

const ribbonSegment = "grid w-max shrink-0 place-items-center whitespace-nowrap px-1 py-1 text-[11px] font-semibold leading-tight";

export type TourStep<StepId extends string> = {
  id: StepId;
  score: number;
  label: TourText;
  tourCommand: TourText;
  demo: DemoSource;
};

export type TourAction = { label: string } & ({ href: string } | { onClick: () => void; practice?: readonly PracticeStep[] });

type TourComponentProps<StepId extends string> = {
  title: TourText;
  stepsLabel?: TourText;
  headline: TourText;
  coverImage: string;
  completionMessage: TourText;
  steps: readonly TourStep<StepId>[];
  completedSteps: ReadonlySet<StepId>;
  iconOnly?: boolean;
  introSeen: boolean;
  lang: TourLanguage;
  onLanguageChange: (lang: TourLanguage) => void;
  onDismiss: () => void;
  getStepAction: (id: StepId, lang: TourLanguage) => TourAction;
};

export function TourComponent<StepId extends string>({
  title,
  stepsLabel,
  headline,
  coverImage,
  completionMessage,
  steps,
  completedSteps,
  iconOnly = false,
  introSeen,
  lang,
  onLanguageChange,
  onDismiss,
  getStepAction,
}: TourComponentProps<StepId>) {
  const [open, setOpen] = useState(() =>
    !introSeen &&
    typeof window !== "undefined" &&
    !window.matchMedia("(min-width: 768px)").matches &&
    steps.some(({ id }) => !completedSteps.has(id)),
  );
  const [replay, setReplay] = useState<string | null>(null);
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);

  useEffect(() => () => stopPracticeTour(), []);

  const labels = copy[lang];
  const nextStep = steps.find(({ id }) => !completedSteps.has(id));
  const activeStep = nextStep ?? steps[0];
  const selectedStep = steps.find(({ id }) => id === replay);
  const action = activeStep && getStepAction(activeStep.id, lang);
  const completedCount = steps.filter(({ id }) => completedSteps.has(id)).length;
  const progressSummary = `${completedCount}/${steps.length} ${labels.completed}`;
  const maxScore = steps.reduce((sum, step) => sum + step.score, 0);
  const earnedScore = steps.reduce((sum, step) =>
    sum + (completedSteps.has(step.id) ? step.score : 0), 0);
  const percent = maxScore > 0 ? Math.round(earnedScore / maxScore * 100) : 0;

  const changeOpen = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setReplay(null);
      onDismiss();
    }
  };

  return (
    <>
      <div className={cn("relative inline-flex shrink-0", iconOnly && "size-8")}>
        {iconOnly && (
          <ChartContainer config={tourChartConfig} initialDimension={{ width: 32, height: 32 }} className="pointer-events-none absolute inset-0 !aspect-auto size-8" aria-hidden="true">
            <RadialBarChart data={[{ progress: percent, fill: "var(--color-primary-600)" }]} startAngle={90} endAngle={-270} innerRadius={12} outerRadius={15}>
              <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
              <RadialBar dataKey="progress" background={{ fill: "var(--color-primary-100)" }} cornerRadius={2} isAnimationActive={false} />
            </RadialBarChart>
          </ChartContainer>
        )}
      <button
        ref={setAnchor}
        type="button"
        className={cn(
          "my-auto" )}
        aria-label={iconOnly ? `${title[lang]} · ${percent}% · ${progressSummary}` : undefined}
        title={iconOnly ? `${title[lang]} · ${percent}%` : undefined}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => changeOpen(!open)}
      >
        {iconOnly ? (
          <BookOpen aria-hidden="true" className="size-5 relative  -left-[1px] -top-[3px] text-primary-700 m-auto" />
        ) : (
          <>
            {title[lang]}
            <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-xs font-semibold tabular-nums">{percent}%</span>
          </>
        )}
      </button>
      </div>

      <ResponsivePopover
        open={open && !selectedStep}
        onOpenChange={changeOpen}
        title={title[lang]}
        compact
        showCloseButton={false}
        popoverAnchor={anchor ?? undefined}
        className="overflow-hidden rounded-none border-0 bg-transparent shadow-none ring-0 md:w-[27rem] md:max-w-[calc(100vw-2rem)] md:p-0 [&_[data-slot=drawer-header]]:sr-only"
        contentClassName="max-h-[88dvh] overflow-x-hidden px-0 pt-0 pb-0 md:max-h-[min(84dvh,44rem)] md:pb-0"
      >
        <div lang={lang === "ml" ? "ml" : "en"} className="relative isolate px-4 pt-2 pb-6 text-center">
          <div aria-hidden="true" className="absolute inset-0 -z-20 hidden rounded-[2rem] bg-primary-50/85 backdrop-blur-sm md:block" />
       
           <div aria-hidden="true" className="absolute inset-x-0 top-[7.25rem] bottom-0 -z-10 rounded-t-[2rem] bg-white md:rounded-[2rem]" />
          {/* <div className="relative z-10 flex items-start justify-between gap-2">
            <div className="flex gap-0.5 rounded-full bg-white/95 p-0.5 shadow-sm" role="group" aria-label={labels.language}>
              {(["ml", "eng"] as const).map((language) => (
                <button
                  key={language}
                  type="button"
                  lang={language === "ml" ? "ml" : "en"}
                  aria-pressed={language === lang}
                  className="min-h-8 rounded-full px-2.5 text-[11px] font-semibold text-gray-600 aria-pressed:bg-primary-100 aria-pressed:text-primary-900"
                  onClick={() => onLanguageChange(language)}
                >
                  {language === "ml" ? "മലയാളം" : "English"}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label={labels.close}
              className="grid size-9 place-items-center rounded-full bg-white/95 text-gray-700 shadow-sm hover:bg-primary-50"
              onClick={() => {
                changeOpen(false);
                anchor?.focus();
              }}
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div> */}

          <div className="relative mx-auto -mt-3 w-[clamp(10rem,59vw,15rem)]">
            <img src={coverImage} alt="" width={800} height={800} className="block aspect-square w-full object-contain" />
            <div
              role="progressbar"
              aria-label={labels.progress}
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={`${percent}% · ${progressSummary}`}
              className="absolute right-[14%] bottom-[2%] size-[4.5rem] rounded-full bg-linear-to-br from-white via-[#fafbfc] to-[#d8dcdf] p-1.5 shadow-[inset_0_1px_0_1px_#fff,0_3px_0_1px_#cdd2d6,0_8px_14px_-4px_#47535b66]"
              style={{ "--tour-progress": `${percent}%` } as React.CSSProperties}
            >
              <span className="grid size-full place-items-center rounded-full bg-[conic-gradient(var(--color-primary-600)_0_var(--tour-progress),var(--color-primary-100)_var(--tour-progress)_100%)] shadow-[inset_0_1px_2px_#35552b33]">
                <span className="grid size-12 place-items-center rounded-full bg-linear-to-br from-white to-[#f5f6f7] text-base font-bold tabular-nums text-gray-950 shadow-[inset_0_1px_0_#fff,0_1px_2px_#49525a33]">
                  {percent}%
                </span>
              </span>
            </div>
          </div>

          <h2 className="mx-auto mt-4 max-w-[19rem] px-2 text-[clamp(1.25rem,5vw,1.65rem)] font-bold leading-tight tracking-tight text-gray-950">
            {nextStep ? headline[lang] : completionMessage[lang]}
          </h2>

          {activeStep && (
            <div className="mt-6 w-full">
              <div className="relative w-full max-w-full -rotate-[2deg] overflow-hidden border-y border-primary-200 text-primary-900">
                <div className={cn(styles.ribbonTrack, "flex w-max min-w-[200%]")}>
                  {(["original", "repeat"] as const).map((copy) => (
                    <div
                      key={copy}
                      aria-hidden={copy === "repeat" || undefined}
                      className="flex min-h-8 min-w-max flex-1 items-center justify-around gap-1"
                    >
                      <span className={ribbonSegment}>{stepsLabel?.[lang] ?? title[lang]}</span>
                      <Dot aria-hidden="true" className="size-4 shrink-0 text-primary-400" />
                      <span aria-current={copy === "original" ? "step" : undefined} className={cn(ribbonSegment, "rounded-full bg-primary-100/60 px-2")}>
                        {activeStep.label[lang]}
                      </span>
                      <Dot aria-hidden="true" className="size-4 shrink-0 text-primary-400" />
                      <span className={ribbonSegment}>{progressSummary}</span>
                      <Dot aria-hidden="true" className="size-4 shrink-0 text-primary-400" />
                    </div>
                  ))}
                </div>
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-linear-to-r from-white to-transparent" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-linear-to-l from-white to-transparent" />
              </div>

              <div className="mt-6">
                <p aria-live="polite" className="mx-auto max-w-xs px-2 text-sm leading-relaxed text-gray-700">{activeStep.tourCommand[lang]}</p>
                <div className="mx-auto mt-4 flex w-full max-w-sm flex-wrap items-center justify-center gap-2.5">
                  {action && ("href" in action ? (
                    <Link
                      to={action.href}
                      className={cn(buttonVariants({ size: "lg" }), "flex-1 gap-2 rounded-xl")}
                      onClick={() => changeOpen(false)}
                    >
                      {action.label}<ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  ) : (
                    <Button
                      type="button"
                      size="lg"
                      className="flex-1 gap-2 rounded-xl"
                      onClick={() => {
                        changeOpen(false);
                        if (action.practice?.length) {
                          void startPracticeTour(action.practice, activeStep.label, lang, activeStep.id, action.onClick);
                        } else {
                          action.onClick();
                        }
                      }}
                    >
                      {action.label}<ArrowRight aria-hidden="true" className="size-4" />
                    </Button>
                  ))}
                  <Button type="button" size="lg" variant="outline" className="flex-1 gap-2 rounded-xl" onClick={() => setReplay(activeStep.id)}>
                    <CirclePlay aria-hidden="true" className="size-4" />{labels.watch}
                  </Button>
                </div>
              </div>

            </div>
          )}
        </div>
      </ResponsivePopover>

      {open && selectedStep && (
        <Suspense fallback={<p role="status" className="fixed inset-0 z-50 grid place-items-center bg-white text-sm text-gray-600">{labels.loading}</p>}>
          <DemoPlayer
            title={title}
            step={selectedStep}
            steps={steps}
            completedSteps={completedSteps}
            onStepChange={setReplay}
            lang={lang}
            onLanguageChange={onLanguageChange}
            onClose={() => setReplay(null)}
          />
        </Suspense>
      )}
    </>
  );
}
