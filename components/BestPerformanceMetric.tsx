import type { LucideIcon } from "lucide-react";

export function BestPerformanceMetric({ icon: Icon, iconClassName, label, value, trigger }: {
  icon: LucideIcon;
  iconClassName: string;
  label: string;
  value: string | number;
  trigger?: React.ComponentProps<"button">;
}) {
  const content = (
    <>
      <Icon className={`size-3.5 shrink-0 ${iconClassName}`} aria-hidden="true" />
      <span className="sr-only">{label}: </span>
      <span className="tabular-nums">{value}</span>
    </>
  );
  const className = "inline-flex items-center gap-1 whitespace-nowrap";
  return trigger ? (
    <button {...trigger} className={`${className} relative cursor-pointer rounded px-0.5 hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary`}>
      {content}
    </button>
  ) : <span className={className}>{content}</span>;
}
