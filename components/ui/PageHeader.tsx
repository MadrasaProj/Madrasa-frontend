import { cn } from "@/lib/utils";
import { LucideIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/auth";
import { useActiveClass } from "@/store/activeClass";
import { useLanguageStore } from "@/store/language";
import { DrawerSelector } from "@/components/DrawerSelector";
import { ClassPicker } from "@/components/ui/ClassPicker";
import { StudentAvatar } from "@/components/teacher/StudentAvatar";

export function PageHeaderSwitchers({ hideChevron = false }: { hideChevron?: boolean }) {
  const { pathname } = useLocation();
  const { user, activeStudentId, setActiveStudent } = useAuthStore();
  const { lang } = useLanguageStore();
  const { classes, activeClassId, setActiveClassId, isLoading } =
    useActiveClass();

  const isParentRoute = /^\/(?:m\/[^/]+\/)?parent(?:\/|$)/.test(pathname);
  const isTeacherRoute = /^\/(?:m\/[^/]+\/)?teacher(?:\/|$)/.test(pathname);
  const studentIds = user?.accessibleStudentIds ?? [];
  const students = user?.accessibleStudents ?? [];
  const currentId = activeStudentId ?? studentIds[0] ?? null;
  const currentStudent = students.find((student) => student.id === currentId);

  if (isParentRoute && user?.actorType === "PARENT" && studentIds.length > 0) {
    return (
      <DrawerSelector
        title={lang === "ml" ? "വിദ്യാർത്ഥിയെ തിരഞ്ഞെടുക്കുക" : "Switch student"}
        options={studentIds.map((id) => {
          const student = students.find((item) => item.id === id);
          return { value: id, label: student?.name ?? "Student" };
        })}
        renderOption={(option) => {
          const student = students.find((item) => item.id === option.value);
          return (
            <>
              <StudentAvatar name={option.label} gender={student?.gender} photoUrl={student?.photoUrl} size="sm" />
              <span className="min-w-0 flex-1 truncate font-medium">{option.label}</span>
            </>
          );
        }}
        value={currentId ?? ""}
        onChange={setActiveStudent}
        placeholder="Student"
        triggerItem={
          <button
            type="button"
            className="inline-flex max-w-40 shrink-0 items-center gap-2 rounded-full border border-gray-200 bg-white px-2 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <StudentAvatar name={currentStudent?.name ?? "Student"} gender={currentStudent?.gender} photoUrl={currentStudent?.photoUrl} size="sm" />
            <span className="line-clamp-1 max-w-[60px] break-all">{currentStudent?.name ?? "Student"}</span>
            {!hideChevron && <ChevronRight className="size-4 shrink-0" />}
          </button>
        }
      />
    );
  }

  if (isTeacherRoute && user?.role === "teacher") {
    return (
      <ClassPicker
        title={lang === "ml" ? "സജീവ ക്ലാസ്" : "Active class"}
        options={[...classes]
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }))
          .map((cls) => ({ value: cls.id, label: cls.name, disabled: isLoading }))}
        value={activeClassId ?? ""}
        onChange={setActiveClassId}
        placeholder={isLoading ? (lang === "ml" ? "ക്ലാസുകൾ ലോഡ് ചെയ്യുന്നു…" : "Loading classes…") : "Class"}
        disabled={isLoading}
      />
    );
  }

  return null;
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  back?: boolean;
  backHref?: string;
  action?: React.ReactNode;
  showActionOnMobile?: boolean;
  hideSwitcherChevron?: boolean;
  switcher?: React.ReactNode;
  children?: React.ReactNode;
}

export function PageHeader({
  title,
  subtitle,
  icon: Icon,
  back,
  backHref,
  action,
  showActionOnMobile,
  hideSwitcherChevron,
  switcher,
  children,
}: PageHeaderProps) {
  const navigate = useNavigate();
  return (
    <div className="relative !p-0  ">
      <div className="h-[50px] "></div>
      <div className="fixed inset-x-0 top-0 z-40 flex h-[50px] items-center justify-between gap-3 border-b border-gray-100 bg-white px-4 lg:left-72 lg:px-8 [&_button:not([data-slot=tabs-trigger],[data-ui-size=icon-xs])]:!h-10 [&_button:not([data-slot=tabs-trigger],[data-ui-size=icon-xs])]:!min-h-10 [&_button:not([data-slot=tabs-trigger],[data-ui-size=icon-xs])]:!rounded-md [&_button:not([data-slot=tabs-trigger],[data-ui-size=icon-xs])]:!px-2.5 [&_button:not([data-slot=tabs-trigger],[data-ui-size=icon-xs])]:!py-2 [&_button:not([data-slot=tabs-trigger],[data-ui-size=icon-xs])]:!text-sm [&_button:not([data-slot=tabs-trigger],[data-ui-size=icon-xs])_svg]:!size-3.5 [&_button[data-slot=tabs-trigger]]:!h-8 [&_button[data-slot=tabs-trigger]]:!min-h-8 [&_button[data-slot=tabs-trigger]]:!rounded-md [&_button[data-slot=tabs-trigger]]:!px-2.5 [&_button[data-slot=tabs-trigger]]:!py-1 [&_button[data-slot=tabs-trigger]]:!text-sm [&_button[data-slot=tabs-trigger]_svg]:!size-3.5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {back && (
            <button
              type="button"
              onClick={() => (backHref ? navigate(backHref) : navigate(-1))}
              aria-label="Go back"
              className="flex size-10 shrink-0 items-center justify-center rounded-md text-gray-600 hover:bg-gray-100"
            >
              <ChevronLeft className="size-4" />
            </button>
          )}
          {Icon && (
            <Icon className="size-4 shrink-0 text-gray-600" />
          )}
          <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-sm font-semibold leading-tight text-gray-900">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-0.5 truncate text-xs leading-tight text-gray-500">
                  {subtitle}
                </p>
              )}
            </div>
            {action && (
              <div className={cn("shrink-0 h-8", showActionOnMobile ? "block" : "hidden sm:block")}>
                {action}
              </div>
            )}
          </div>
          {switcher ?? <PageHeaderSwitchers hideChevron={hideSwitcherChevron} />}
        </div>
      </div>
    </div>
  );
}

interface SectionHeaderProps {
  title: string;
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeader({
  title,
  action,
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn("flex items-center justify-between mb-3", className)}>
      <h2 className="text-base font-semibold text-gray-700">{title}</h2>
      {action}
    </div>
  );
}
