import { useState, type MouseEvent } from "react";
import { ResponsivePopover } from "@/components/ui/responsivePopover";
import type { BestPerformer, OverallBestPerformer } from "@/lib/best-performance-api";

type Performer = BestPerformer | OverallBestPerformer;
type Metric = "attendance" | "homework" | "exam" | "ibadah" | "prayers" | "pages" | "streak" | "consistency" | "score" | `custom:${string}`;
type DetailGroup = {
  key: Metric;
  title: string;
  rows: [string, string | number][];
  explanation?: string;
};

export function useBestPerformanceDetails(lang: string, customItems?: { key: string; label: string }[], onViewDetails?: () => void) {
  const [selection, setSelection] = useState<{
    performer: Performer;
    metric?: Metric;
    anchor: HTMLButtonElement;
  } | null>(null);

  const label = (en: string, ml: string) => lang === "ml" ? ml : en;
  const detailLabel = label("Performance details", "പ്രകടന വിവരങ്ങൾ");

  const metricLabels: Record<Exclude<Metric, `custom:${string}`>, string> = {
    attendance: label("Attendance", "ഹാജർ"),
    homework: label("Homework", "ഹോംവർക്ക്"),
    exam: label("Exams", "പരീക്ഷകൾ"),
    ibadah: label("Ibadah", "ഇബാദത്ത്"),
    prayers: label("Prayers", "നമസ്കാരങ്ങൾ"),
    pages: label("Quran pages", "ഖുർആൻ പേജുകൾ"),
    streak: label("Streak", "തുടർച്ച"),
    consistency: label("Consistency", "സ്ഥിരത"),
    score: label("Ibadah score", "ഇബാദത്ത് സ്കോർ"),
  };

  function trigger(performer: Performer, metric?: Metric, name?: string) {
    const key = metric?.startsWith("custom:") ? metric.slice(7) : undefined;
    const metricName = key ? customItems?.find((item) => item.key === key)?.label ?? key
      : metricLabels[metric as keyof typeof metricLabels];

    return {
      type: "button" as const,
      "aria-haspopup": "dialog" as const,
      "aria-expanded": selection?.performer === performer && selection.metric === metric,
      "aria-label": `${performer.name} · ${name ?? metricName ?? detailLabel}`,
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        setSelection({ performer, metric, anchor: event.currentTarget });
        onViewDetails?.();
      },
    };
  }

  function overlay(performer: Performer | undefined, metric?: Metric, name?: string) {
    if (!performer) return null;
    return (
      <button
        {...trigger(performer, metric, name)}
        className="absolute inset-0 m-0! cursor-pointer rounded-[inherit] hover:bg-primary/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      />
    );
  }

  function groups(performer: Performer): DetailGroup[] {
    const prayers = label("Recorded prayers", "രേഖപ്പെടുത്തിയ നമസ്കാരങ്ങൾ");
    const pages = label("Quran pages", "ഖുർആൻ പേജുകൾ");
    const streak = label("Streak (days)", "തുടർച്ച (ദിവസങ്ങൾ)");
    const consistency = label("Consistency", "സ്ഥിരത");
    const points = label("Overall points", "ആകെ സ്കോറിലെ പോയിന്റുകൾ");
    const percent = (value: number) => `${value}%`;
    const allocation = ({ score, maxScore }: { score: number; maxScore: number }) =>
      maxScore > 0 ? `${score}/${maxScore}` : label("Outside the score allocation", "സ്കോറിൽ ഉൾപ്പെടുത്തിയിട്ടില്ല");

    if ("attendance" in performer) {
      const { attendance, homework, exam, ibadah } = performer;
      return [
        { key: "attendance", title: label("Attendance", "ഹാജർ"), rows: [
          [points, allocation(attendance)],
          [label("Attendance rate", "ഹാജർ നിരക്ക്"), percent(attendance.rate)],
          [label("Days present", "ഹാജരായ ദിവസങ്ങൾ"), attendance.presentDays],
          [label("Working days", "പ്രവൃത്തി ദിവസങ്ങൾ"), attendance.totalWorkingDaytillToday ?? attendance.totalDays],
        ], explanation: label("The rate is based on days present out of working days in the selected period. Late arrivals count as present.", "തിരഞ്ഞെടുത്ത കാലയളവിലെ പ്രവൃത്തി ദിവസങ്ങളിൽ ഹാജരായ ദിവസങ്ങളുടെ അനുപാതമാണ് നിരക്ക്. വൈകിയെത്തിയ ദിവസങ്ങളും ഹാജറായി കണക്കാക്കും.") },
        { key: "homework", title: label("Homework", "ഹോംവർക്ക്"), rows: [
          [points, allocation(homework)],
          [label("Completion rate", "പൂർത്തീകരണ നിരക്ക്"), percent(homework.rate)],
          [label("Completed", "പൂർത്തിയാക്കിയവ"), homework.completed],
          [label("Assignments due", "സമർപ്പിക്കേണ്ട ഹോംവർക്കുകൾ"), homework.assigned],
        ], explanation: label("Homework due in the selected period counts as complete when submitted or checked.", "തിരഞ്ഞെടുത്ത കാലയളവിൽ സമർപ്പിക്കേണ്ട ഹോംവർക്ക് സമർപ്പിച്ചാലോ പരിശോധിച്ചാലോ പൂർത്തിയായതായി കണക്കാക്കും.") },
        { key: "exam", title: label("Exams", "പരീക്ഷകൾ"), rows: [
          [points, allocation(exam)],
          [label("Marks percentage", "മാർക്ക് ശതമാനം"), percent(exam.averagePercentage)],
          [label("Results counted", "കണക്കാക്കിയ ഫലങ്ങൾ"), exam.examsCount],
        ], explanation: label("The percentage uses total marks earned out of total possible marks across the included results.", "ഉൾപ്പെടുത്തിയ ഫലങ്ങളിലെ ആകെ ലഭിച്ച മാർക്കും ആകെ പരമാവധി മാർക്കും ഉപയോഗിച്ചാണ് ശതമാനം കണക്കാക്കുന്നത്.") },
        { key: "ibadah", title: label("Ibadah", "ഇബാദത്ത്"), rows: [
          [points, allocation(ibadah)], [label("Ibadah percentage", "ഇബാദത്ത് ശതമാനം"), percent(ibadah.percentage)],
          [prayers, ibadah.totalPrayers], [pages, ibadah.totalQuranPages],
          [streak, ibadah.streak], [consistency, percent(ibadah.consistency)],
        ], explanation: label("Ibadah counts toward the overall score. Without daily logs, it contributes zero points.", "ആകെ സ്കോറിൽ ഇബാദത്തും ഉൾപ്പെടും. ദിവസേന രേഖകൾ ഇല്ലെങ്കിൽ പൂജ്യം പോയിന്റാണ് ലഭിക്കുക.") },
      ];
    }

    const result: DetailGroup[] = [
      { key: "score", title: label("Ibadah score", "ഇബാദത്ത് സ്കോർ"), rows: [
        [label("Points earned", "ലഭിച്ച പോയിന്റുകൾ"), performer.score],
        [label("Score percentage", "സ്കോർ ശതമാനം"), percent(performer.scorePercentage)],
      ], explanation: label("The score combines points from recorded prayers, Quran reading, and configured activities.", "രേഖപ്പെടുത്തിയ നമസ്കാരങ്ങൾ, ഖുർആൻ വായന, മറ്റ് പ്രവർത്തനങ്ങൾ എന്നിവയുടെ പോയിന്റുകൾ ചേർത്താണ് സ്കോർ.") },
      { key: "prayers", title: prayers, rows: [[label("Total prayers", "ആകെ നമസ്കാരങ്ങൾ"), performer.totalPrayers]] },
      { key: "pages", title: pages, rows: [[label("Total pages read", "ആകെ വായിച്ച പേജുകൾ"), performer.totalQuranPages]] },
      { key: "streak", title: streak, rows: [[label("Consecutive days", "തുടർച്ചയായ ദിവസങ്ങൾ"), performer.streak]] },
      { key: "consistency", title: consistency, rows: [
        [label("Days with a log", "രേഖയുള്ള ദിവസങ്ങൾ"), performer.daysWithLog],
        [label("Share of period", "കാലയളവിലെ ശതമാനം"), percent(performer.consistency)],
      ] },
    ];

    for (const [key, value] of Object.entries(performer.customCounts ?? {})) {
      result.push({
        key: `custom:${key}`,
        title: customItems?.find((item) => item.key === key)?.label ?? key,
        rows: [[label("Recorded total", "രേഖപ്പെടുത്തിയ ആകെ എണ്ണം"), value]],
      });
    }
    return result;
  }

  const performer = selection?.performer;
  const visibleGroups = performer ? groups(performer).filter((group) => !selection?.metric || group.key === selection.metric) : [];
  const title = selection?.metric ? visibleGroups[0]?.title ?? detailLabel : detailLabel;

  const popover = (
    <ResponsivePopover
      open={!!selection}
      onOpenChange={(open) => { if (!open) setSelection(null); }}
      popoverAnchor={selection?.anchor}
      title={title}
      compact
      className="md:w-88"
      contentClassName="max-h-[65dvh] p-4"
    >
      {performer && (
        <>
          <p className="mb-1 text-sm font-bold text-gray-950">{performer.name}</p>
          {"attendance" in performer && (
            <p className="mb-3 text-xs text-gray-600">
              {[performer.className, !selection?.metric && `${label("Overall score", "ആകെ സ്കോർ")} ${performer.totalScore}/${performer.attendance.maxScore + performer.homework.maxScore + performer.exam.maxScore + performer.ibadah.maxScore}`].filter(Boolean).join(" · ")}
            </p>
          )}
          <div className="space-y-3">
            {visibleGroups.map((group) => (
              <section key={group.key} className="rounded-xl bg-gray-50 p-3">
                <h3 className="text-sm font-semibold text-gray-950">{group.title}</h3>
                <dl className="mt-2 space-y-1.5 text-xs">
                  {group.rows.map(([name, value]) => (
                    <div key={name} className="flex justify-between gap-3">
                      <dt className="text-gray-600">{name}</dt>
                      <dd className="text-right font-semibold tabular-nums text-gray-950">{value}</dd>
                    </div>
                  ))}
                </dl>
                {group.explanation && <p className="mt-2 text-xs leading-relaxed text-gray-600">{group.explanation}</p>}
              </section>
            ))}
          </div>
        </>
      )}
    </ResponsivePopover>
  );
  return { trigger, overlay, popover };
}
