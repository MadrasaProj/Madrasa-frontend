import { lazy, Suspense, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, Check, CirclePlay, Compass, GraduationCap, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Button, buttonVariants } from "@/components/ui/button";
import { ResponsivePopover } from "@/components/ui/responsivePopover";
import {
  adminStudentTour,
  adminStudentTourSteps,
  readTourValue,
  subscribeToAdminStudentTour,
  useAdminStudentTourScope,
  writeTourValue,
  type AdminStudentTourStep,
} from "@/lib/admin-student-tour";
import { getTenantSlugFromPath, withTenantPrefix } from "@/lib/tenant-routing";
import { cn } from "@/lib/utils";

const StudentTourReplay = lazy(() => import("./StudentTourReplay"));

const copy = {
  ml: {
    title: "വിദ്യാർത്ഥി ഗൈഡ്",
    progress: "നിങ്ങളുടെ പുരോഗതി",
    completed: "ഘട്ടങ്ങൾ പൂർത്തിയായി",
    doneStep: "പൂർത്തിയായി",
    next: "അടുത്ത ഘട്ടം",
    done: "വിദ്യാർത്ഥി ഗൈഡിലെ എല്ലാ ഘട്ടങ്ങളും പൂർത്തിയായി.",
    go: "വിദ്യാർത്ഥികൾ തുറക്കുക",
    tryStep: "ഈ ഘട്ടം ചെയ്യൂ",
    clearSearch: "എല്ലാ വിദ്യാർത്ഥികളെയും കാണുക",
    addFirst: "ആദ്യ വിദ്യാർത്ഥിയെ ചേർക്കുക",
    watch: "വീഡിയോ കാണുക",
    loading: "വീഡിയോ ലോഡ് ചെയ്യുന്നു…",
    close: "അടയ്ക്കുക",
    language: "ഗൈഡിന്റെ ഭാഷ",
  },
  eng: {
    title: "Students guide",
    progress: "Your progress",
    completed: "steps completed",
    doneStep: "Completed",
    next: "Next step",
    done: "You’ve completed the Students guide.",
    go: "Open Students",
    tryStep: "Try this step",
    clearSearch: "Show all students",
    addFirst: "Add your first student",
    watch: "Watch demo",
    loading: "Loading replay…",
    close: "Close",
    language: "Guide language",
  },
};

type Props = {
  onGoToStep?: (step: AdminStudentTourStep) => void;
  profileRecovery?: "clearSearch" | "addFirst";
};

export function AdminStudentTour(props: Props) {
  const scope = useAdminStudentTourScope();
  return scope ? <StudentTourPopover key={scope} scope={scope} {...props} /> : null;
}

function StudentTourPopover({ scope, onGoToStep, profileRecovery }: Props & { scope: string }) {
  const { pathname } = useLocation();
  const studentsHref = withTenantPrefix("/admin/students", getTenantSlugFromPath(pathname));
  const introKey = `${scope}:students:intro-seen`;
  const languageKey = `${scope}:students:language`;
  const [open, setOpen] = useState(() =>
    !readTourValue(introKey) &&
    !window.matchMedia("(min-width: 768px)").matches &&
    adminStudentTourSteps.some((step) => !readTourValue(`${scope}:${step}`)),
  );
  const [replay, setReplay] = useState<AdminStudentTourStep | null>(null);
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const replayPanel = useRef<HTMLDivElement>(null);
  const headingId = useId();

  const completed = useSyncExternalStore(subscribeToAdminStudentTour, () =>
    adminStudentTourSteps.map((step) => readTourValue(`${scope}:${step}`) === "1" ? "1" : "0").join(""),
  );
  const preference = useSyncExternalStore(subscribeToAdminStudentTour, () => readTourValue(languageKey));
  const lang = preference === "eng" ? "eng" : "ml";
  const labels = copy[lang];
  const nextStep = adminStudentTourSteps.find((_, index) => completed[index] === "0");
  const actionLabel = (nextStep === "students/view-profile" || nextStep === "students/edit") && profileRecovery
    ? labels[profileRecovery]
    : labels.tryStep;
  const completedCount = [...completed].filter((value) => value === "1").length;
  const maxScore = adminStudentTourSteps.reduce((sum, step) => sum + adminStudentTour[step].score, 0);
  const earnedScore = adminStudentTourSteps.reduce((sum, step, index) =>
    sum + (completed[index] === "1" ? adminStudentTour[step].score : 0), 0);
  const percent = Math.round(earnedScore / maxScore * 100);

  useEffect(() => {
    if (replay) replayPanel.current?.scrollIntoView({ block: "nearest" });
  }, [replay]);

  const changeOpen = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setReplay(null);
      writeTourValue(introKey, "1");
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
        <Compass aria-hidden="true" className="size-4" />
        {labels.title}
        <span className="tabular-nums">{percent}%</span>
      </Button>
      <ResponsivePopover
        open={open}
        onOpenChange={changeOpen}
        compact
        title={labels.title}
        showCloseButton={false}
        popoverAnchor={anchor ?? undefined}
        className="rounded-t-3xl bg-white md:w-[25rem] md:max-w-[calc(100vw-2rem)] md:rounded-2xl md:p-0"
        contentClassName="max-h-[80dvh] px-4 pb-5 md:max-h-[min(77dvh,42rem)] md:p-4"
        headerAction={
          <button type="button" aria-label={labels.close} className="grid size-9 place-items-center rounded-lg hover:bg-gray-100" onClick={() => changeOpen(false)}>
            <X aria-hidden="true" className="size-5" />
          </button>
        }
      >
        <div lang={lang === "ml" ? "ml" : "en"} className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1 rounded-lg bg-gray-100 p-0.5" role="group" aria-label={labels.language}>
              {(["ml", "eng"] as const).map((language) => (
                <button
                  key={language}
                  type="button"
                  lang={language === "ml" ? "ml" : "en"}
                  aria-pressed={language === lang}
                  className="min-h-8 rounded-md px-2 text-xs font-semibold text-gray-700 aria-pressed:bg-white aria-pressed:text-primary-900 aria-pressed:shadow-sm"
                  onClick={() => writeTourValue(languageKey, language)}
                >
                  {language === "ml" ? "മലയാളം" : "English"}
                </button>
              ))}
            </div>
            <button type="button" aria-label={labels.close} className="hidden size-9 place-items-center rounded-lg hover:bg-gray-100 md:grid" onClick={() => { changeOpen(false); anchor?.focus(); }}>
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>

          <section aria-labelledby={headingId} className="flex items-center gap-4 rounded-2xl border border-primary-100 bg-linear-to-br from-primary-50 to-white p-3.5">
            <div
              role="progressbar"
              aria-label={labels.progress}
              aria-valuenow={percent}
              className="grid size-[4.25rem] shrink-0 place-items-center rounded-full bg-[conic-gradient(var(--color-primary-600)_0_var(--tour-progress),var(--color-primary-100)_var(--tour-progress)_100%)]"
              style={{ "--tour-progress": `${percent}%` } as React.CSSProperties}
            >
              <span className="grid size-[3.5rem] place-items-center rounded-full bg-white text-sm font-bold tabular-nums text-primary-900">{percent}%</span>
            </div>
            <div>
              <h2 id={headingId} className="flex items-center gap-1.5 text-sm font-bold text-primary-950">
                <GraduationCap aria-hidden="true" className="size-4" />
                {labels.progress}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-gray-600" aria-live="polite">
                {completedCount}/{adminStudentTourSteps.length} {labels.completed}
              </p>
            </div>
          </section>

          {nextStep ? (
            <section>
              <h3 className="text-xs font-bold text-primary-800">{labels.next}</h3>
              <p className="mt-1.5 text-sm font-semibold leading-relaxed text-gray-950">{adminStudentTour[nextStep].tourCommand[lang]}</p>
              {onGoToStep ? (
                <Button type="button" size="sm" className="mt-2.5 gap-2" onClick={() => {
                  changeOpen(false);
                  onGoToStep(nextStep);
                }}>
                  {actionLabel}<ArrowRight aria-hidden="true" />
                </Button>
              ) : (
                <Link to={studentsHref} className={cn(buttonVariants({ size: "sm" }), "mt-2.5 gap-2")} onClick={() => changeOpen(false)}>
                  {labels.go}<ArrowRight aria-hidden="true" />
                </Link>
              )}
            </section>
          ) : (
            <p className="text-sm font-semibold text-primary-900">{labels.done}</p>
          )}

          {(replay || nextStep) && (
            <div ref={replayPanel} className="rounded-xl border border-gray-200 bg-gray-50 p-2.5">
              {replay ? (
                <Suspense fallback={<p role="status" className="p-2 text-sm">{labels.loading}</p>}>
                  <StudentTourReplay key={replay} step={replay} lang={lang} onClose={() => setReplay(null)} />
                </Suspense>
              ) : (
                <button type="button" onClick={() => setReplay(nextStep ?? null)} className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-1 text-left text-sm font-semibold text-gray-800 hover:bg-white">
                  <CirclePlay aria-hidden="true" className="size-5 text-primary-700" />
                  {labels.watch}
                </button>
              )}
            </div>
          )}

          <ol className="divide-y divide-gray-100">
            {adminStudentTourSteps.map((step, index) => {
              const done = completed[index] === "1";
              return (
                <li key={step} className="flex items-center gap-2.5 py-1 text-xs" aria-current={step === nextStep ? "step" : undefined}>
                  <span className={cn("grid size-6 shrink-0 place-items-center rounded-full font-semibold", done ? "bg-primary-100 text-primary-900" : "bg-gray-100 text-gray-700")}>
                    {done ? <Check aria-hidden="true" className="size-3.5" /> : index + 1}
                  </span>
                  <span className="flex-1 text-gray-800">
                    {adminStudentTour[step].label[lang]}
                    {done && <span className="sr-only"> · {labels.doneStep}</span>}
                  </span>
                  <button
                    type="button"
                    aria-label={`${labels.watch} · ${adminStudentTour[step].label[lang]}`}
                    aria-pressed={replay === step}
                    onClick={() => setReplay(replay === step ? null : step)}
                    className="grid size-9 place-items-center rounded-lg text-gray-600 hover:bg-primary-50 aria-pressed:text-primary-800"
                  >
                    <CirclePlay aria-hidden="true" className="size-4" />
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </ResponsivePopover>
    </>
  );
}
