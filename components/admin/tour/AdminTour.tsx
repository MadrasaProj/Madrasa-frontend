import { useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { TourComponent, type TourAction, type TourStep } from "@/components/tour/TourComponent";
import { practiceSteps } from "./practiceSteps";
import type { TourLanguage, TourText } from "@/components/tour/DemoPlayer";
import { readTourValue, subscribeToAdminTour, useAdminTourReady, useAdminTourScope, writeTourValue } from "@/lib/admin-tour-progress";
import { getTenantSlugFromPath, withTenantPrefix } from "@/lib/tenant-routing";

export type AdminTourDefinition<StepId extends string> = {
  id: string;
  title: TourText;
  stepsLabel?: TourText;
  headline: TourText;
  modulePath: string;
  moduleAction: TourText;
  coverImage: string;
  completionMessage: TourText;
  steps: readonly TourStep<StepId>[];
};

type AdminTourProps<StepId extends string> = {
  tour: AdminTourDefinition<StepId>;
  iconOnly?: boolean;
  allowIntro?: boolean;
  getStepAction?: (step: StepId, lang: TourLanguage) => TourAction;
};

export function AdminTour<StepId extends string>(props: AdminTourProps<StepId>) {
  const scope = useAdminTourScope();
  const ready = useAdminTourReady(scope);
  return scope && ready ? <ScopedAdminTour key={`${scope}:${props.tour.id}`} scope={scope} {...props} /> : null;
}

function ScopedAdminTour<StepId extends string>({
  scope,
  tour,
  iconOnly,
  allowIntro = true,
  getStepAction,
}: AdminTourProps<StepId> & { scope: string }) {
  const { pathname } = useLocation();
  const moduleHref = withTenantPrefix(tour.modulePath, getTenantSlugFromPath(pathname));
  const introKey = `${scope}:${tour.id}:intro-seen`;
  const languageKey = `${scope}:${tour.id}:language`;
  const completed = useSyncExternalStore(subscribeToAdminTour, () =>
    tour.steps.map(({ id }) => readTourValue(`${scope}:${id}`) === "1" ? "1" : "0").join(""),
  );
  const preference = useSyncExternalStore(subscribeToAdminTour, () => readTourValue(languageKey));
  const completedSteps = new Set(tour.steps.filter((_, index) => completed[index] === "1").map(({ id }) => id));

  return (
    <TourComponent
      title={tour.title}
      stepsLabel={tour.stepsLabel}
      headline={tour.headline}
      coverImage={tour.coverImage}
      completionMessage={tour.completionMessage}
      steps={tour.steps}
      completedSteps={completedSteps}
      iconOnly={iconOnly}
      introSeen={!allowIntro || Boolean(readTourValue(introKey))}
      lang={preference === "ml" ? "ml" : "eng"}
      onLanguageChange={(lang) => writeTourValue(languageKey, lang)}
      onDismiss={() => writeTourValue(introKey, "1")}
      getStepAction={(step, lang) => {
        const action = getStepAction?.(step, lang);
        if (!action) return { href: moduleHref, label: tour.moduleAction[lang] };
        if ("onClick" in action && action.label === (lang === "ml" ? "ഈ ഘട്ടം ചെയ്യൂ" : "Try this step")) {
          return { ...action, practice: action.practice ?? practiceSteps[step] };
        }
        return action;
      }}
    />
  );
}
