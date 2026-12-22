import type { DriveStep, Driver } from "driver.js";
import type { TourLanguage, TourText } from "./DemoPlayer";
import "driver.js/dist/driver.css";

export type PracticeStep = {
  selector: string;
  instruction: TourText;
  action?: "click" | "input" | "save" | "wait";
  required?: boolean;
  confirmationSelector?: string;
};

let active: Driver | undefined;
let request = 0;

function visible(selector: string) {
  return Array.from(document.querySelectorAll<HTMLElement>(selector)).find((element) =>
    element.getClientRects().length && !element.closest("[data-ending-style], [data-closed], [hidden]"),
  );
}

export function stopPracticeTour() {
  request++;
  active?.destroy();
  active = undefined;
}

export async function startPracticeTour(
  steps: readonly PracticeStep[],
  title: TourText,
  lang: TourLanguage,
  completionId: string,
  fallback: () => void,
) {
  stopPracticeTour();
  const token = request;
  const { driver } = await import("driver.js");
  // Allow the guide popover's closing animation and focus restoration to finish.
  await new Promise<void>((resolve) => window.setTimeout(resolve, 450));
  if (request !== token) return;

  if (!visible(steps[0].selector)) {
    fallback();
    return;
  }

  const next = lang === "ml" ? "അടുത്തത്" : "Next";
  const done = lang === "ml" ? "പൂർത്തിയായി" : "Done";
  const requiredMessage = lang === "ml" ? "ആവശ്യമായ വിവരം നൽകുക." : "Fill in this field to continue.";
  const complete = (event: Event) => {
    if ((event as CustomEvent<string>).detail === completionId &&
        flow.getActiveIndex() === steps.length - 1) {
      flow.destroy();
    }
  };
  const resolveTarget = (step: PracticeStep) =>
    (step.confirmationSelector && visible(step.confirmationSelector)) || visible(step.selector);

  let positionFrame: number | undefined;
  let lastPosition: DOMRect | undefined;
  let lastElement: Element | undefined;
  let blurObserver: MutationObserver | undefined;

  const syncOverlayBlur = () => {
    const overlay = document.querySelector<SVGSVGElement>(".driver-overlay");
    const path = overlay?.querySelector("path");
    if (!overlay || !path) return;

    blurObserver?.disconnect();
    const syncClip = () => {
      const shape = path.getAttribute("d")?.replace(/\s+/g, " ").trim();
      if (!shape) return;
      // Match the SVG spotlight so the highlighted control stays sharp.
      overlay.style.clipPath = `path(evenodd, "${shape}")`;
      overlay.setAttribute("data-practice-blur", "");
    };
    syncClip();
    blurObserver = new MutationObserver(syncClip);
    blurObserver.observe(path, { attributes: true, attributeFilter: ["d"] });
  };

  const refreshMovedHighlight = (tour: Driver) => {
    const element = tour.getActiveElement();
    if (!element?.isConnected) return;
    const position = element.getBoundingClientRect();
    if (element === lastElement && lastPosition &&
        position.x === lastPosition.x && position.y === lastPosition.y &&
        position.width === lastPosition.width && position.height === lastPosition.height) return;
    lastElement = element;
    lastPosition = position;
    tour.refresh();
  };

  const trackOpeningAnimation = (tour: Driver) => {
    if (positionFrame !== undefined) window.cancelAnimationFrame(positionFrame);
    const deadline = performance.now() + 650;
    const track = () => {
      refreshMovedHighlight(tour);
      positionFrame = performance.now() < deadline && tour.isActive()
        ? window.requestAnimationFrame(track)
        : undefined;
    };
    positionFrame = window.requestAnimationFrame(track);
  };

  const driveSteps: DriveStep[] = steps.map((step, index) => ({
    element: () => resolveTarget(step) as HTMLElement,
    waitForElement: 5000,
    onElementMissing: (_element, _step, { driver: tour, cause }) => {
      if (cause === "removed" && steps[index + 1] && visible(steps[index + 1].selector)) {
        tour.moveNext();
      }
      return false;
    },
    focus: "none",
    onHighlighted: (element, _step, { driver: tour }) => {
      syncOverlayBlur();
      // Drawers animate with CSS transforms, which do not trigger Driver.js's resize observer.
      trackOpeningAnimation(tour);
      if (step.action !== "input" || !(element instanceof HTMLElement)) return;
      // The underlying drawer may restore its focus as it opens.
      window.setTimeout(() => {
        if (tour.getActiveElement() === element && element.isConnected) element.focus({ preventScroll: true });
      }, 100);
    },
    advanceOn: step.action === "click" ? "click" : false,
    popover: {
      title: title[lang],
      description: step.instruction[lang],
      showButtons: step.action === "click" || step.action === "save" || step.action === "wait"
        ? ["close"]
        : ["next", "close"],
      nextBtnText: index === steps.length - 1 ? done : next,
      onNextClick: (element, _step, { driver: tour }) => {
        if (step.required && element instanceof HTMLInputElement && !element.value.trim()) {
          element.focus();
          tour.nudge(requiredMessage);
          return;
        }
        if (tour.hasNextStep()) tour.moveNext();
        else tour.destroy();
      },
    },
  }));

  const onFieldFocus = (event: FocusEvent) => {
    const index = flow.getActiveIndex();
    if (index === undefined || steps[index].action !== "input") return;
    const following = steps[index + 1];
    const current = flow.getActiveElement();
    if (following?.action !== "input" || !(current instanceof HTMLInputElement)) return;
    if ((!steps[index].required || current.value.trim()) &&
        event.target === resolveTarget(following)) flow.moveNext();
  };
  const onFieldEnter = (event: KeyboardEvent) => {
    const index = flow.getActiveIndex();
    if (event.key !== "Enter" || index === undefined || steps[index].action !== "input" ||
        event.target !== flow.getActiveElement()) return;
    event.preventDefault();
    if (steps[index].required && event.target instanceof HTMLInputElement && !event.target.value.trim()) {
      flow.nudge(requiredMessage);
      return;
    }
    if (flow.hasNextStep()) flow.moveNext();
    else flow.destroy();
  };

  // Advance when an asynchronous upload replaces its drop zone with the review screen.
  let watch: number | undefined;
  const flow = driver({
    steps: driveSteps,
    animate: false,
    showProgress: true,
    allowClose: true,
    allowPageInteraction: true,
    allowScroll: true,
    allowKeyboardControl: false,
    overlayClickBehavior: "none",
    overlayOpacity: 0.15,
    stagePadding: 6,
    stageRadius: 14,
    popoverClass: "madrasa-tour-popover",
    onDestroyed: () => {
      window.removeEventListener("admin-tour:step-performed", complete);
      document.removeEventListener("focusin", onFieldFocus);
      document.removeEventListener("keydown", onFieldEnter);
      if (watch !== undefined) window.clearInterval(watch);
      if (positionFrame !== undefined) window.cancelAnimationFrame(positionFrame);
      blurObserver?.disconnect();
      if (active === flow) active = undefined;
    },
  });
  active = flow;
  window.addEventListener("admin-tour:step-performed", complete);
  document.addEventListener("focusin", onFieldFocus);
  document.addEventListener("keydown", onFieldEnter);
  flow.drive();
  watch = window.setInterval(() => {
    if (positionFrame === undefined) refreshMovedHighlight(flow);
    const index = flow.getActiveIndex();
    if (index === undefined) return;
    const current = steps[index];
    const following = steps[index + 1];
    if (current.action === "wait" && following && visible(following.selector)) {
      flow.moveNext();
    }
    if (current.action === "save" && completionId.startsWith("students/")) {
      const invalidIndex = steps.findIndex((step) =>
        step.action === "input" && visible(step.selector)?.getAttribute("aria-invalid") === "true",
      );
      if (invalidIndex >= 0 && !resolveTarget(current)) flow.moveTo(invalidIndex);
      const target = resolveTarget(current);
      if (target && flow.getActiveElement() !== target) flow.moveTo(index);
    }
  }, 150);
}
