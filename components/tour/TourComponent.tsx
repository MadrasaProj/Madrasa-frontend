import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, CirclePlay, Compass, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Button, buttonVariants } from "@/components/ui/button";
import { ResponsivePopover } from "@/components/ui/responsivePopover";
import { cn } from "@/lib/utils";
import type { DemoSource, TourLanguage, TourText } from "./DemoPlayer";

const DemoPlayer = lazy(() => import("./DemoPlayer"));

const copy = {
  ml: {
    progress: "നിങ്ങളുടെ പുരോഗതി",
    completed: "ഘട്ടങ്ങൾ പൂർത്തിയായി",
    doneStep: "പൂർത്തിയായി",
    steps: "ഘട്ടങ്ങൾ",
    watch: "വീഡിയോ കാണുക",
    loading: "വീഡിയോ ലോഡ് ചെയ്യുന്നു…",
    language: "ഗൈഡിന്റെ ഭാഷ",
  },
  eng: {
    progress: "Your progress",
    completed: "steps completed",
    doneStep: "Completed",
    steps: "Tour steps",
    watch: "View demo",
    loading: "Loading replay…",
    language: "Guide language",
  },
};

export type TourStep<StepId extends string> = {
  id: StepId;
  score: number;
  label: TourText;
  tourCommand: TourText;
  demo: DemoSource;
};

export type TourAction = { label: string } & ({ href: string } | { onClick: () => void });
export type TourIcon = LucideIcon | string;

type TourComponentProps<StepId extends string> = {
  title: TourText;
  icon?: TourIcon;
  headline: TourText;
  coverImage: string;
  completionMessage: TourText;
  steps: readonly TourStep<StepId>[];
  completedSteps: ReadonlySet<StepId>;
  introSeen: boolean;
  lang: TourLanguage;
  onLanguageChange: (lang: TourLanguage) => void;
  onDismiss: () => void;
  getStepAction: (id: StepId, lang: TourLanguage) => TourAction;
};

export function TourComponent<StepId extends string>({
  title,
  icon: Icon = Compass,
  headline,
  coverImage,
  completionMessage,
  steps,
  completedSteps,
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
  const [selectedStepId, setSelectedStepId] = useState<StepId | null>(null);
  const [replay, setReplay] = useState<StepId | null>(null);
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const activeStepRef = useRef<HTMLButtonElement>(null);

  const labels = copy[lang];
  const nextStep = steps.find(({ id }) => !completedSteps.has(id));
  const activeStep = steps.find(({ id }) => id === selectedStepId) ?? nextStep ?? steps[0];
  const selectedStep = steps.find(({ id }) => id === replay);
  const action = activeStep && getStepAction(activeStep.id, lang);
  const completedCount = steps.filter(({ id }) => completedSteps.has(id)).length;
  const maxScore = steps.reduce((sum, step) => sum + step.score, 0);
  const earnedScore = steps.reduce((sum, step) =>
    sum + (completedSteps.has(step.id) ? step.score : 0), 0);
  const percent = maxScore > 0 ? Math.round(earnedScore / maxScore * 100) : 0;

  useEffect(() => {
    if (!open || selectedStep || !activeStep) return;
    const frame = requestAnimationFrame(() => {
      activeStepRef.current?.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, selectedStep, activeStep?.id]);

  const changeOpen = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setReplay(null);
      setSelectedStepId(null);
      onDismiss();
    }
  };

  return (
    <>
      <Button
        ref={setAnchor}
        type="button"
        size="sm"
        variant="outline"
        className="gap-2 rounded-full border-primary-200 bg-primary-50 text-primary-900 shadow-none"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => changeOpen(!open)}
      >
        {typeof Icon === "string" ? (
          <img src={Icon} alt="" width={24} height={24} className="size-6 shrink-0 object-contain" />
        ) : (
          <Icon aria-hidden="true" className="size-4" />
        )}
        {title[lang]}
        <span className="tabular-nums">{percent}%</span>
      </Button>

      <ResponsivePopover
        open={open && !selectedStep}
        onOpenChange={changeOpen}
        compact
        showCloseButton={false}
        popoverAnchor={anchor ?? undefined}
        className="rounded-t-3xl bg-white md:w-[432px] md:max-w-[calc(100vw-2rem)] md:rounded-2xl md:p-0"
        contentClassName="max-h-[85dvh] px-4 pb-5 pt-4 md:max-h-[min(80dvh,42rem)] md:p-4"
      >
        <div lang={lang === "ml" ? "ml" : "en"} className="flex flex-col items-center space-y-4 text-center">
          <div className="relative mx-auto flex w-full max-w-[400px] items-center justify-center pt-1">
            <div
              className="absolute top-0 left-0 flex gap-0.5 rounded-lg bg-gray-100 p-0.5"
              role="group"
              aria-label={labels.language}
            >
              {(["ml", "eng"] as const).map((language) => (
                <button
                  key={language}
                  type="button"
                  lang={language === "ml" ? "ml" : "en"}
                  aria-pressed={language === lang}
                  className="min-h-7 rounded-md px-2 text-[11px] font-semibold text-gray-600 transition-colors aria-pressed:bg-white aria-pressed:text-primary-900 aria-pressed:shadow-xs"
                  onClick={() => onLanguageChange(language)}
                >
                  {language === "ml" ? "മലയാളം" : "English"}
                </button>
              ))}
            </div>

            <div
              role="progressbar"
              aria-label={`${labels.progress}: ${completedCount}/${steps.length} ${labels.completed}`}
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              title={`${completedCount}/${steps.length} ${labels.completed}`}
              className="absolute top-0 right-0 grid size-11 place-items-center rounded-full bg-[conic-gradient(var(--color-primary-600)_0_var(--tour-progress),var(--color-primary-100)_var(--tour-progress)_100%)]"
              style={{ "--tour-progress": `${percent}%` } as React.CSSProperties}
            >
              <span className="grid size-8 place-items-center rounded-full bg-white text-[11px] font-bold tabular-nums text-primary-900">
                {percent}%
              </span>
            </div>

            <img
              src={coverImage}
              alt=""
              width={800}
              height={800}
              className="size-56 object-contain sm:size-64"
            />
          </div>

          <div className="space-y-1 px-2">
            <h2 className="text-base font-bold leading-snug tracking-tight text-gray-950">
              {nextStep ? headline[lang] : completionMessage[lang]}
            </h2>
            {activeStep && (
              <p className="text-sm leading-relaxed text-gray-600">
                {activeStep.tourCommand[lang]}
              </p>
            )}
          </div>

          {steps.length > 0 && (
            <div
              role="group"
              aria-label={labels.steps}
              className="w-full overflow-x-auto overscroll-x-contain px-2 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <div className="mx-auto inline-flex min-w-full items-center justify-center rounded-xl bg-gray-100/90 p-1">
                {steps.map((step, index) => {
                  const isActive = step.id === activeStep?.id;
                  const done = completedSteps.has(step.id);
                  return (
                    <Button
                      key={step.id}
                      ref={isActive ? activeStepRef : undefined}
                      type="button"
                      size="sm"
                      variant={isActive ? "default" : "ghost"}
                      data-ui-style={isActive ? "3d" : undefined}
                      aria-pressed={isActive}
                      aria-current={isActive ? "step" : undefined}
                      onClick={() => setSelectedStepId(step.id)}
                      className={cn(
                        "shrink-0 gap-1.5 rounded-xl px-3 text-xs whitespace-nowrap transition-all",
                        isActive
                          ? "relative z-10 -mx-1 px-3.5 font-semibold ring-2 ring-white"
                          : "relative z-0 text-gray-600 hover:bg-white/70 hover:text-gray-900",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                          isActive
                            ? "bg-white/20 text-primary-foreground"
                            : done
                              ? "bg-primary-100 text-primary-800"
                              : "bg-gray-200/80 text-gray-700",
                        )}
                      >
                        {done ? <Check aria-hidden="true" className="size-3" /> : index + 1}
                      </span>
                      <span>{step.label[lang]}</span>
                      {done && <span className="sr-only"> · {labels.doneStep}</span>}
                    </Button>
                  );
                })}
              </div>
            </div>
          )}

          {activeStep && (
            <div className="flex w-full max-w-[400px] items-center justify-center gap-2.5">
              {action && ("href" in action ? (
                <Link
                  to={action.href}
                  className={cn(buttonVariants({ size: "sm" }), "flex-1 gap-2 rounded-xl")}
                  onClick={() => changeOpen(false)}
                >
                  {action.label}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  className="flex-1 gap-2 rounded-xl"
                  onClick={() => {
                    changeOpen(false);
                    action.onClick();
                  }}
                >
                  {action.label}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Button>
              ))}
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="flex-1 gap-2 rounded-xl"
                onClick={() => setReplay(activeStep.id)}
              >
                <CirclePlay aria-hidden="true" className="size-4" />
                {labels.watch}
              </Button>
            </div>
          )}
        </div>
      </ResponsivePopover>

      <ResponsivePopover
        open={open && selectedStep !== undefined}
        onOpenChange={(isOpen) => {
          if (!isOpen) setReplay(null);
        }}
        compact
        showCloseButton={false}
        popoverAnchor={anchor ?? undefined}
        className="rounded-t-3xl bg-white md:w-[30rem] md:max-w-[calc(100vw-2rem)] md:rounded-2xl md:p-0"
        contentClassName="max-h-[85dvh] px-4 pb-5 pt-4 md:max-h-[min(80dvh,42rem)] md:p-4"
      >
        {selectedStep && (
          <Suspense fallback={<p role="status" className="p-4 text-center text-sm text-gray-600">{labels.loading}</p>}>
            <DemoPlayer
              key={selectedStep.id}
              source={selectedStep.demo}
              title={selectedStep.label[lang]}
              lang={lang}
              onClose={() => setReplay(null)}
            />
          </Suspense>
        )}
      </ResponsivePopover>
    </>
  );
}
