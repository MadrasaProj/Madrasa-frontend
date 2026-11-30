import { useState, type ReactNode } from "react";
import { BookOpen, Braces, RotateCcw, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Item, ItemContent, ItemTitle } from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import {
  ObjectArrayControl,
  type ObjectArraySchema,
} from "@ui/ai/storybook";
import type { AttendanceEntry } from "@/lib/attendance-api";
import {
  ChatBlockRenderer,
  ConfirmBlock,
  ListBlock,
  TakeAttendance,
  type ChatAnswer,
  type ConfirmBlockData,
  type ListBlockData,
} from "@ui/ai/chatComponents";
import { cn } from "@/lib/utils";

type StoryId =
  | "list-default"
  | "list-single"
  | "list-locked"
  | "confirm-default"
  | "confirm-locked"
  | "attendance-default"
  | "attendance-overrides";

const STORIES: {
  group: string;
  items: { id: StoryId; label: string; hint: string }[];
}[] = [
  {
    group: "Chat blocks",
    items: [
      { id: "list-default", label: "List · multi", hint: "Select / unselect" },
      { id: "list-single", label: "List · single", hint: "Radio behaviour" },
      { id: "list-locked", label: "List · submitted", hint: "Locked state" },
      { id: "confirm-default", label: "Confirm · yes/no", hint: "Interactive" },
      { id: "confirm-locked", label: "Confirm · submitted", hint: "Locked state" },
    ],
  },
  {
    group: "Attendance",
    items: [
      { id: "attendance-default", label: "Take attendance", hint: "Mock students" },
      { id: "attendance-overrides", label: "Attendance · defaults", hint: "Records override" },
    ],
  },
];

const LIST_ITEMS = [
  { id: "class-1", title: "Grade 1 — Al-Falah", description: "24 students · Morning", tags: ["Quran", "Arabic"] },
  { id: "class-2", title: "Grade 2 — An-Nur", description: "19 students · Morning", tags: ["Quran"] },
  { id: "class-3", title: "Grade 3 — Ar-Rahman", description: "22 students · Evening", tags: ["Hifz", "Arabic"] },
  { id: "class-4", title: "Grade 4 — Al-Ikhlas", description: "18 students · Evening", tags: ["Hifz"] },
];

const MOCK_STUDENTS = [
  { id: "s-1", name: "Ahmad bin Khalil", adno: "2026-001" },
  { id: "s-2", name: "Ibrahim bin Yusuf", adno: "2026-002" },
  { id: "s-3", name: "Musa bin Harun", adno: "2026-003" },
  { id: "s-4", name: "Zaid bin Amir", adno: "2026-004" },
  { id: "s-5", name: "Umar bin Salim", adno: "2026-005" },
];

const MOCK_DEFAULT_ATTENDANCE = [
  { studentId: "s-2", status: "ABSENT" as const, notes: "Absent with permission" },
  { studentId: "s-4", status: "SICK" as const },
  { studentId: "s-5", status: "LATE" as const, lateComing: true, lateComingTime: "09:15" },
];

const ATTENDANCE_SCHEMA: ObjectArraySchema = {
  type: "array",
  fields: [
    { key: "studentId", label: "studentId", type: "string", default: "" },
    {
      key: "status",
      label: "status",
      type: "enum",
      options: ["PRESENT", "ABSENT", "LEAVE", "SICK", "LATE", "EXCUSED"],
      default: "PRESENT",
    },
    { key: "notes", label: "notes", type: "string", default: "" },
    { key: "lateComing", label: "lateComing", type: "boolean", default: false },
    { key: "lateComingTime", label: "lateComingTime", type: "string", default: "" },
  ],
};

type ListArgs = {
  title: string;
  description: string;
  icon: string;
  submitLabel: string;
  multi: boolean;
  min: number;
  max: number;
  disabled: boolean;
};

type ConfirmArgs = {
  title: string;
  description: string;
  icon: string;
  yesLabel: string;
  noLabel: string;
  disabled: boolean;
};

type AttendanceArgs = {
  className: string;
  date: string;
};

const DEFAULT_LIST_ARGS: ListArgs = {
  title: "Which classes should I look at?",
  description: "Pick the classes you want included in the summary.",
  icon: "mdi:school-outline",
  submitLabel: "Use selected",
  multi: true,
  min: 1,
  max: 3,
  disabled: false,
};

const DEFAULT_CONFIRM_ARGS: ConfirmArgs = {
  title: "Include attendance in the summary?",
  description: "Adds a weekly attendance breakdown for each selected class.",
  icon: "mdi:clipboard-check-outline",
  yesLabel: "Yes",
  noLabel: "No",
  disabled: false,
};

const DEFAULT_ATTENDANCE_ARGS: AttendanceArgs = {
  className: "Grade 1 — Al-Falah",
  date: "2026-11-28",
};

const LOCKED_LIST_ANSWER: ChatAnswer = {
  blockId: "story-list",
  type: "list",
  action: "select_classes",
  selectedIds: ["class-1", "class-3"],
};

const LOCKED_CONFIRM_ANSWER: ChatAnswer = {
  blockId: "story-confirm",
  type: "confirm",
  action: "include_attendance",
  value: true,
};

const CODE_SNIPPETS: Record<StoryId, string> = {
  "list-default": `<ListBlock\n  block={{ type: "list", id, action, title, items, multi: true }}\n  onSubmit={(answer) => send(answer)}\n/>`,
  "list-single": `<ListBlock\n  block={{ type: "list", id, action, title, items, multi: false }}\n  onSubmit={(answer) => send(answer)}\n/>`,
  "list-locked": `<ListBlock\n  block={block}\n  answer={{ blockId, type: "list", action, selectedIds }}\n/>`,
  "confirm-default": `<ConfirmBlock\n  block={{ type: "confirm", id, action, title }}\n  onSubmit={(answer) => send(answer)}\n/>`,
  "confirm-locked": `<ConfirmBlock\n  block={block}\n  answer={{ blockId, type: "confirm", action, value: true }}\n/>`,
  "attendance-default": `<TakeAttendance\n  classId={classId}\n  date="2026-11-28"\n  className="Grade 1 — Al-Falah"\n/>\n// renders AttendanceEditorContent`,
  "attendance-overrides": `<TakeAttendance\n  classId={classId}\n  date="2026-11-28"\n  defaultAttendance={[\n    { studentId, status: "ABSENT", notes: "..." },\n    { studentId, status: "SICK" },\n  ]}\n/>`,
};

function listBlock(args: ListArgs): ListBlockData {
  return {
    type: "list",
    id: "story-list",
    action: "select_classes",
    title: args.title,
    description: args.description,
    icon: args.icon,
    items: LIST_ITEMS,
    multi: args.multi,
    min: args.min,
    max: args.max,
    submitLabel: args.submitLabel,
  };
}

function confirmBlock(args: ConfirmArgs): ConfirmBlockData {
  return {
    type: "confirm",
    id: "story-confirm",
    action: "include_attendance",
    title: args.title,
    description: args.description,
    icon: args.icon,
    yesLabel: args.yesLabel,
    noLabel: args.noLabel,
  };
}

function ControlRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Item className="flex-wrap items-center gap-3 border-0 bg-transparent px-0 py-1.5">
      <ItemContent className="min-w-0 flex-1">
        <ItemTitle className="line-clamp-none text-xs font-medium text-muted-foreground">
          {label}
        </ItemTitle>
      </ItemContent>
      {children}
    </Item>
  );
}

function TextControl({
  label,
  value,
  onChange,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <ControlRow label={label}>
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn("h-9 w-52 bg-background", className)}
      />
    </ControlRow>
  );
}

function NumberControl({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <ControlRow label={label}>
      <Input
        type="number"
        value={value}
        min={0}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-9 w-20 bg-background"
      />
    </ControlRow>
  );
}

function BoolControl({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <ControlRow label={label}>
      <Switch checked={value} onCheckedChange={(checked) => onChange(!!checked)} />
    </ControlRow>
  );
}

export default function AiDemoPage() {
  const [activeStory, setActiveStory] = useState<StoryId>("list-default");
  const [listArgs, setListArgs] = useState<ListArgs>(DEFAULT_LIST_ARGS);
  const [confirmArgs, setConfirmArgs] = useState<ConfirmArgs>(DEFAULT_CONFIRM_ARGS);
  const [attendanceArgs, setAttendanceArgs] = useState<AttendanceArgs>(
    DEFAULT_ATTENDANCE_ARGS,
  );
  const [defaultsByStory, setDefaultsByStory] = useState<
    Record<"attendance-default" | "attendance-overrides", AttendanceEntry[]>
  >({
    "attendance-default": [],
    "attendance-overrides": MOCK_DEFAULT_ATTENDANCE,
  });
  const [listAnswer, setListAnswer] = useState<ChatAnswer>();
  const [confirmAnswer, setConfirmAnswer] = useState<ChatAnswer>();
  const [lastAction, setLastAction] = useState<{
    story: string;
    payload: unknown;
  } | null>(null);

  function resetAll() {
    setListArgs(DEFAULT_LIST_ARGS);
    setConfirmArgs(DEFAULT_CONFIRM_ARGS);
    setAttendanceArgs(DEFAULT_ATTENDANCE_ARGS);
    setDefaultsByStory({
      "attendance-default": [],
      "attendance-overrides": MOCK_DEFAULT_ATTENDANCE,
    });
    setListAnswer(undefined);
    setConfirmAnswer(undefined);
    setLastAction(null);
  }

  const attendanceDefaults =
    defaultsByStory[
      activeStory as "attendance-default" | "attendance-overrides"
    ] ?? [];

  const isListStory =
    activeStory === "list-default" ||
    activeStory === "list-single" ||
    activeStory === "list-locked";
  const isConfirmStory =
    activeStory === "confirm-default" || activeStory === "confirm-locked";

  function renderPreview() {
    if (isListStory) {
      const args =
        activeStory === "list-single" ? { ...listArgs, multi: false } : listArgs;
      if (activeStory === "list-locked") {
        return <ListBlock block={listBlock(args)} answer={LOCKED_LIST_ANSWER} />;
      }
      return (
        <ChatBlockRenderer
          key={activeStory}
          block={listBlock(args)}
          answer={listAnswer}
          disabled={args.disabled}
          onSubmit={(answer) => {
            setListAnswer(answer);
            setLastAction({ story: "ListBlock", payload: answer });
          }}
        />
      );
    }

    if (isConfirmStory) {
      if (activeStory === "confirm-locked") {
        return (
          <ConfirmBlock block={confirmBlock(confirmArgs)} answer={LOCKED_CONFIRM_ANSWER} />
        );
      }
      return (
        <ConfirmBlock
          block={confirmBlock(confirmArgs)}
          answer={confirmAnswer}
          disabled={confirmArgs.disabled}
          onSubmit={(answer) => {
            setConfirmAnswer(answer);
            setLastAction({ story: "ConfirmBlock", payload: answer });
          }}
        />
      );
    }

    return (
      <TakeAttendance
        key={activeStory}
        classId="story-class"
        date={attendanceArgs.date}
        className={attendanceArgs.className}
        students={MOCK_STUDENTS}
        defaultAttendance={attendanceDefaults}
        onSubmit={(records) =>
          setLastAction({
            story: "TakeAttendance",
            payload: {
              classId: "story-class",
              date: attendanceArgs.date,
              records,
            },
          })
        }
      />
    );
  }

  function renderControls() {
    if (isListStory) {
      return (
        <>
          <TextControl label="title" value={listArgs.title} onChange={(title) => setListArgs({ ...listArgs, title })} />
          <TextControl label="description" value={listArgs.description} onChange={(description) => setListArgs({ ...listArgs, description })} />
          <TextControl label="icon" value={listArgs.icon} onChange={(icon) => setListArgs({ ...listArgs, icon })} />
          <TextControl label="submitLabel" value={listArgs.submitLabel} onChange={(submitLabel) => setListArgs({ ...listArgs, submitLabel })} />
          <BoolControl label="multi" value={activeStory === "list-single" ? false : listArgs.multi} onChange={(multi) => setListArgs({ ...listArgs, multi })} />
          <NumberControl label="min" value={listArgs.min} onChange={(min) => setListArgs({ ...listArgs, min })} />
          <NumberControl label="max" value={listArgs.max} onChange={(max) => setListArgs({ ...listArgs, max })} />
          <BoolControl label="disabled" value={listArgs.disabled} onChange={(disabled) => setListArgs({ ...listArgs, disabled })} />
        </>
      );
    }

    if (isConfirmStory) {
      return (
        <>
          <TextControl label="title" value={confirmArgs.title} onChange={(title) => setConfirmArgs({ ...confirmArgs, title })} />
          <TextControl label="description" value={confirmArgs.description} onChange={(description) => setConfirmArgs({ ...confirmArgs, description })} />
          <TextControl label="icon" value={confirmArgs.icon} onChange={(icon) => setConfirmArgs({ ...confirmArgs, icon })} />
          <TextControl label="yesLabel" value={confirmArgs.yesLabel} onChange={(yesLabel) => setConfirmArgs({ ...confirmArgs, yesLabel })} />
          <TextControl label="noLabel" value={confirmArgs.noLabel} onChange={(noLabel) => setConfirmArgs({ ...confirmArgs, noLabel })} />
          <BoolControl label="disabled" value={confirmArgs.disabled} onChange={(disabled) => setConfirmArgs({ ...confirmArgs, disabled })} />
        </>
      );
    }

    return (
      <>
        <TextControl label="className" value={attendanceArgs.className} onChange={(className) => setAttendanceArgs({ ...attendanceArgs, className })} />
        <TextControl label="date" value={attendanceArgs.date} onChange={(date) => setAttendanceArgs({ ...attendanceArgs, date })} />
        <ObjectArrayControl
          label="defaultAttendance"
          value={attendanceDefaults}
          schema={ATTENDANCE_SCHEMA}
          onChange={(value) =>
            setDefaultsByStory((prev) => ({
              ...prev,
              [activeStory as "attendance-default" | "attendance-overrides"]:
                value as AttendanceEntry[],
            }))
          }
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="sticky top-0 z-10 bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BookOpen className="size-5" />
            </span>
            <div>
              <h1 className="text-sm font-semibold">AI Components</h1>
              <p className="text-xs text-muted-foreground">
                Storybook · interactive playground
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={resetAll}
            className="border-0 bg-muted/60"
          >
            <RotateCcw className="size-4" />
            Reset all
          </Button>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 lg:flex-row">
        <aside className="flex shrink-0 gap-4 overflow-x-auto lg:w-48 lg:flex-col lg:overflow-visible">
          {STORIES.map((group) => (
            <div key={group.group} className="flex shrink-0 flex-col gap-1 lg:block">
              <p className="px-2 pb-2 text-[0.6875rem] font-semibold uppercase tracking-wide text-muted-foreground">
                {group.group}
              </p>
              {group.items.map((story) => (
                <Button
                  key={story.id}
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveStory(story.id)}
                  className={cn(
                    "h-auto w-44 shrink-0 flex-col items-start gap-0.5 border-0 px-2.5 py-2 text-left",
                    activeStory === story.id
                      ? "bg-primary/10 text-primary hover:bg-primary/15"
                      : "text-foreground hover:bg-muted/70",
                  )}
                >
                  <span className="text-xs font-medium">{story.label}</span>
                  <span className="text-[0.6875rem] font-normal text-muted-foreground">
                    {story.hint}
                  </span>
                </Button>
              ))}
            </div>
          ))}
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mb-4">
            <h2 className="text-lg font-semibold">
              {STORIES.flatMap((group) => group.items).find((story) => story.id === activeStory)?.label}
            </h2>
            <p className="text-sm text-muted-foreground">
              Edit the args in Controls, then interact with the canvas.
            </p>
          </div>

          <section aria-label="Story canvas" className="rounded-2xl bg-muted/40 p-4 sm:p-6">
            <div className="mx-auto max-w-xl">{renderPreview()}</div>
          </section>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Card className="gap-0 rounded-xl py-0 shadow-none ring-0">
              <CardHeader className="flex flex-row items-center gap-2 px-4 pt-4 pb-2">
                <SlidersHorizontal className="size-4 text-primary" />
                <CardTitle className="text-sm font-semibold">Controls</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">{renderControls()}</CardContent>
            </Card>

            <Card className="gap-0 rounded-xl py-0 shadow-none ring-0">
              <CardHeader className="flex flex-row items-center gap-2 px-4 pt-4 pb-2">
                <Braces className="size-4 text-primary" />
                <CardTitle className="text-sm font-semibold">Actions</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <p className="pb-2 text-xs text-muted-foreground">
                  Latest payload from the canvas
                </p>
                <pre className="overflow-x-auto rounded-lg bg-muted/60 p-3 font-mono text-[0.7rem] leading-relaxed">
                  {lastAction
                    ? JSON.stringify(lastAction.payload, null, 2)
                    : "Interact with the story to see its payload."}
                </pre>
                <p className="pt-4 pb-2 text-xs text-muted-foreground">Usage</p>
                <pre className="overflow-x-auto rounded-lg bg-muted/60 p-3 font-mono text-[0.7rem] leading-relaxed">
                  {CODE_SNIPPETS[activeStory]}
                </pre>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
