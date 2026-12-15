import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  User,
  ClipboardList,
  BookOpen,
  FileText,
  CreditCard,
  BarChart3,
  Bell,
  Settings,
  Star,
  UserCircle,
  Home,
  GraduationCap,
  Moon,
  IndianRupee,
  BadgeCheck,
  FileBarChart2,
  Megaphone,
  UserCog,
  Activity,
  LogOut,
  Building2,
  ShieldCheck,
  UserCircle2,
  School,
  Clock,
  ChevronDown,
  FilePen,
  ClipboardCheck,
  Image,
  Trophy,
  Menu,
  X,
  Languages,
  MapPin,
  Receipt,
  Download,
  Shapes,
  Briefcase,
  Target,
  LifeBuoy,
  RefreshCw,
  CalendarDays,
  CalendarRange,
  Sparkles,
  MessageSquare,
  Zap,
  AlertCircle,
} from "lucide-react";
import { ResponsivePopover } from "@/components/ui/responsivePopover";
import OnboardingDrawer from "@/components/twa/OnboardingDrawer";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useAuthStore } from "@/store/auth";
import { useLanguageStore } from "@/store/language";
import { t } from "@/lib/i18n";
import { useState, useEffect, useRef } from "react";
import { type ClientConfig } from "@/lib/config-api";
import { useClientConfig } from "@/lib/queries";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import { ButtonGroup } from "./ui/button-group";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./ui/collapsible";
import {
  Sidebar as ShadSidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

type NavKey =
  | "dashboard"
  | "students"
  | "teachers"
  | "classes"
  | "subjects"
  | "fees"
  | "idCards"
  | "exams"
  | "classTests"
  | "checkin"
  | "reports"
  | "logs"
  | "config"
  | "attendance"
  | "homework"
  | "diary"
  | "ibadah"
  | "performance"
  | "home"
  | "leaveRequests"
  | "results"
  | "alerts"
  | "overview"
  | "finance"
  | "announcements"
  | "notifications"
  | "holidays"
  | "madrasas"
  | "usageHealth"
  | "superUsers"
  | "platformReports"
  | "profile"
  | "teacherCheckin"
  | "socialFrames"
  | "posters"
  | "artsfest"
  | "academics"
  | "operations"
  | "financeExtras"
  | "settings"
  | "bestPerformance"
  | "feeTypes"
  | "globalClassSubjects"
  | "leads"
  | "commissions"
  | "support"
  | "renewals"
  | "districts"
  | "expenses"
  | "crmOperations"
  | "crmAiBeta"
  | "crmAiLeads"
  | "crmAiWhatsapp"
  | "crmAiAutomations"
  | "crmAiUnanswered"
  | "crmSales"
  | "contentMedia"
  | "coreManagement"
  | "ibadahConfig"
  | "academicYears";

const adminLinks = [
  { href: "/admin", icon: LayoutDashboard, key: "dashboard" as NavKey },
  { href: "/admin/students", icon: Users, key: "students" as NavKey },
  
  { href: "/admin/classes", icon: School, key: "classes" as NavKey },
  { href: "/admin/subjects", icon: BookOpen, key: "subjects" as NavKey },
  { href: "/admin/teachers", icon: UserCog, key: "teachers" as NavKey },
  {
    href: "/admin/teacher-attendance",
    icon: ClipboardCheck,
    key: "teacherCheckin" as NavKey,
  },
  {
    href: "/admin/attendance",
    icon: ClipboardList,
    key: "attendance" as NavKey,
  },
  {
    href: "/admin/leave-requests",
    icon: FilePen,
    key: "leaveRequests" as NavKey,
  },
  { href: "/admin/ibadah", icon: Moon, key: "ibadah" as NavKey },
  { href: "/admin/fees", icon: CreditCard, key: "fees" as NavKey, exact: true },
  { href: "/admin/fees/types", icon: CreditCard, key: "feeTypes" as NavKey },
  { href: "/admin/id-cards", icon: BadgeCheck, key: "idCards" as NavKey },
  { href: "/admin/social-frames", icon: Image, key: "socialFrames" as NavKey },
  { href: "/admin/posters", icon: FileText, key: "posters" as NavKey },
  {
    href: "/admin/exams",
    icon: GraduationCap,
    key: "exams" as NavKey,
    exact: true,
  },
  {
    href: "/admin/exams/class-test",
    icon: GraduationCap,
    key: "classTests" as NavKey,
  },
  { href: "/admin/reports", icon: BarChart3, key: "reports" as NavKey },
  { href: "/admin/logs", icon: Activity, key: "logs" as NavKey },
  { href: "/admin/notifications", icon: Bell, key: "notifications" as NavKey },
  { href: "/admin/holidays", icon: CalendarDays, key: "holidays" as NavKey },
  { href: "/admin/config", icon: Settings, key: "config" as NavKey },
  {
    href: "/admin/best-performance",
    icon: Trophy,
    key: "bestPerformance" as NavKey,
  },
  {
    href: "/admin/academic-year",
    icon: CalendarRange,
    key: "academicYears" as NavKey,
  },
  { href: "/admin/profile", icon: UserCircle2, key: "profile" as NavKey },
];

const teacherLinks = [
  { href: "/teacher", icon: Home, key: "home" as NavKey },
  { href: "/teacher/checkin", icon: Clock, key: "checkin" as NavKey },
  {
    href: "/teacher/attendance",
    icon: ClipboardList,
    key: "attendance" as NavKey,
  },
  {
    href: "/teacher/leave-requests",
    icon: FilePen,
    key: "leaveRequests" as NavKey,
  },
  { href: "/teacher/homework", icon: BookOpen, key: "homework" as NavKey },
  { href: "/teacher/diary", icon: FileText, key: "diary" as NavKey },
  { href: "/teacher/ibadah", icon: Moon, key: "ibadah" as NavKey },
  { href: "/teacher/fees", icon: CreditCard, key: "fees" as NavKey },
  {
    href: "/teacher/exams",
    icon: GraduationCap,
    key: "exams" as NavKey,
    exact: true,
  },
  {
    href: "/teacher/exams/class-test",
    icon: GraduationCap,
    key: "classTests" as NavKey,
  },
  { href: "/teacher/performance", icon: Star, key: "performance" as NavKey },
  {
    href: "/teacher/reports/individual",
    icon: FileText,
    key: "reports" as NavKey,
  },
  {
    href: "/teacher/best-performance",
    icon: Trophy,
    key: "bestPerformance" as NavKey,
  },
  {
    href: "/teacher/notifications",
    icon: Bell,
    key: "notifications" as NavKey,
  },
  { href: "/teacher/profile", icon: UserCircle2, key: "profile" as NavKey },
];

const parentLinks = [
  { href: "/parent", icon: Home, key: "home" as NavKey },
  { href: "/parent/students", icon: User, key: "students" as NavKey },
  {
    href: "/parent/attendance",
    icon: ClipboardList,
    key: "attendance" as NavKey,
  },
  { href: "/parent/ibadah", icon: Moon, key: "ibadah" as NavKey },
  {
    href: "/parent/leave-requests",
    icon: FilePen,
    key: "leaveRequests" as NavKey,
  },
  { href: "/parent/homework", icon: BookOpen, key: "homework" as NavKey },
  { href: "/parent/diary", icon: FileText, key: "diary" as NavKey },
  { href: "/parent/fees", icon: CreditCard, key: "fees" as NavKey },
  { href: "/parent/id-cards", icon: BadgeCheck, key: "idCards" as NavKey },
  { href: "/parent/social-frames", icon: Image, key: "socialFrames" as NavKey },
  { href: "/parent/results", icon: GraduationCap, key: "results" as NavKey },
  {
    href: "/parent/best-performance",
    icon: Trophy,
    key: "bestPerformance" as NavKey,
  },
  { href: "/parent/notifications", icon: Bell, key: "notifications" as NavKey },
  { href: "/parent/profile", icon: UserCircle2, key: "profile" as NavKey },
];

const committeeLinks = [
  { href: "/committee", icon: BarChart3, key: "overview" as NavKey },
  { href: "/committee/finance", icon: IndianRupee, key: "finance" as NavKey },
  { href: "/committee/students", icon: Users, key: "students" as NavKey },
  {
    href: "/committee/attendance",
    icon: ClipboardList,
    key: "attendance" as NavKey,
  },
  {
    href: "/committee/teacher-attendance",
    icon: ClipboardCheck,
    key: "teacherCheckin" as NavKey,
  },
  { href: "/committee/reports", icon: FileBarChart2, key: "reports" as NavKey },
  {
    href: "/committee/announcements",
    icon: Megaphone,
    key: "announcements" as NavKey,
  },
  {
    href: "/committee/best-performance",
    icon: Trophy,
    key: "bestPerformance" as NavKey,
  },
  { href: "/committee/profile", icon: UserCircle2, key: "profile" as NavKey },
];

const superAdminLinks: NavLink[] = [
  { href: "/admin", icon: LayoutDashboard, key: "dashboard" as NavKey, exact: true },
  { href: "/admin/madrasas", icon: Building2, key: "madrasas" as NavKey },
  { href: "/admin/usage-health", icon: Activity, key: "usageHealth" as NavKey },
  {
    href: "/admin/super-users",
    icon: ShieldCheck,
    key: "superUsers" as NavKey,
  },
  {
    href: "/admin/global-class-subjects",
    icon: BookOpen,
    key: "globalClassSubjects" as NavKey,
  },
  {
    href: "/admin/platform-reports",
    icon: BarChart3,
    key: "platformReports" as NavKey,
  },
  { href: "/admin/crm-ai/leads", icon: Target, key: "crmAiLeads" as NavKey },
  { href: "/admin/crm-ai/whatsapp", icon: MessageSquare, key: "crmAiWhatsapp" as NavKey },
  { href: "/admin/crm-ai/campaigns", icon: Zap, key: "crmAiAutomations" as NavKey },
  { href: "/admin/crm-ai/unanswered", icon: AlertCircle, key: "crmAiUnanswered" as NavKey },
  { href: "/admin/crm/districts", icon: MapPin, key: "districts" as NavKey },
  // Temporarily hidden old CRM links:
  // { href: "/admin/crm/operations", icon: Briefcase, key: "crmOperations" as NavKey },
  // { href: "/admin/crm/leads", icon: Target, key: "leads" as NavKey },
  // { href: "/admin/crm/support", icon: LifeBuoy, key: "support" as NavKey },
  // { href: "/admin/crm/commissions", icon: IndianRupee, key: "commissions" as NavKey },
  // { href: "/admin/crm/renewals", icon: RefreshCw, key: "renewals" as NavKey },
  // { href: "/admin/crm/expenses", icon: Receipt, key: "expenses" as NavKey },
  { href: "/admin/social-frames", icon: Image, key: "socialFrames" as NavKey },
  { href: "/admin/posters", icon: FileText, key: "posters" as NavKey },
  { href: "/admin/profile", icon: UserCircle2, key: "profile" as NavKey },
];

const getSuperAdminCategories = (role: string, actorType?: string) => {
  const artsfestLink = getArtsfestLink(role, actorType);
  return [
    {
      id: "coreManagement",
      titleKey: "coreManagement" as NavKey,
      icon: LayoutDashboard,
      links: [
        { href: "/admin", icon: LayoutDashboard, key: "dashboard" as NavKey, exact: true },
        { href: "/admin/madrasas", icon: Building2, key: "madrasas" as NavKey },
        { href: "/admin/usage-health", icon: Activity, key: "usageHealth" as NavKey },
        { href: "/admin/super-users", icon: ShieldCheck, key: "superUsers" as NavKey },
        { href: "/admin/global-class-subjects", icon: BookOpen, key: "globalClassSubjects" as NavKey },
        { href: "/admin/platform-reports", icon: BarChart3, key: "platformReports" as NavKey },
      ],
    },
    {
      id: "crmSales",
      titleKey: "crmSales" as NavKey,
      icon: Target,
      links: [
        { href: "/admin/crm-ai/leads", icon: Target, key: "crmAiLeads" as NavKey },
        { href: "/admin/crm-ai/whatsapp", icon: MessageSquare, key: "crmAiWhatsapp" as NavKey },
        { href: "/admin/crm-ai/campaigns", icon: Zap, key: "crmAiAutomations" as NavKey },
        { href: "/admin/crm-ai/unanswered", icon: AlertCircle, key: "crmAiUnanswered" as NavKey },
        { href: "/admin/crm/districts", icon: MapPin, key: "districts" as NavKey },
        // Temporarily hidden old CRM links:
        // { href: "/admin/crm/operations", icon: Briefcase, key: "crmOperations" as NavKey },
        // { href: "/admin/crm/leads", icon: Target, key: "leads" as NavKey },
        // { href: "/admin/crm/support", icon: LifeBuoy, key: "support" as NavKey },
        // { href: "/admin/crm/commissions", icon: IndianRupee, key: "commissions" as NavKey },
        // { href: "/admin/crm/renewals", icon: RefreshCw, key: "renewals" as NavKey },
        // { href: "/admin/crm/expenses", icon: Receipt, key: "expenses" as NavKey },
      ],
    },
    {
      id: "contentMedia",
      titleKey: "contentMedia" as NavKey,
      icon: Image,
      links: [
        { href: "/admin/social-frames", icon: Image, key: "socialFrames" as NavKey },
        { href: "/admin/posters", icon: FileText, key: "posters" as NavKey },
        artsfestLink,
      ],
    },
    {
      id: "settings",
      titleKey: "settings" as NavKey,
      icon: Settings,
      links: [
        { href: "/admin/profile", icon: UserCircle2, key: "profile" as NavKey },
      ],
    },
  ];
};

interface NavLink {
  href: string;
  icon: any;
  key: NavKey;
  isExternal?: boolean;
  exact?: boolean;
}

const getArtsfestLink = (role: string, actorType?: string): NavLink => {
  const isAdmin = role === "admin" || actorType === "SUPER_ADMIN";
  const envUrl = isAdmin
    ? import.meta.env.VITE_ARTSFEST_ADMIN_URL
    : import.meta.env.VITE_ARTSFEST_USER_URL;

  const defaultUrl = isAdmin
    ? "artsfestadmin.feztify.com"
    : "artsfest.feztify.com";
  const targetUrl = envUrl || defaultUrl;

  const href = /^https?:\/\//i.test(targetUrl)
    ? targetUrl
    : `https://${targetUrl}`;

  return {
    href,
    icon: Trophy,
    key: "artsfest",
    isExternal: true,
  };
};

function insertArtsfestLink(
  links: NavLink[],
  role: string,
  actorType?: string,
): NavLink[] {
  const artsfestLink = getArtsfestLink(role, actorType);
  const profileIndex = links.findIndex((l) => l.key === "profile");
  if (profileIndex !== -1) {
    return [
      ...links.slice(0, profileIndex),
      artsfestLink,
      ...links.slice(profileIndex),
    ];
  }
  return [...links, artsfestLink];
}

const getAdminCategories = (role: string, actorType?: string) => {
  const links = insertArtsfestLink(adminLinks, role, actorType);
  return [
    {
      id: "overview",
      titleKey: "overview" as NavKey,
      icon: LayoutDashboard,
      links: links.filter((l) =>
        ["dashboard", "reports", "logs", "notifications"].includes(l.key),
      ),
    },
    {
      id: "academics",
      titleKey: "academics" as NavKey,
      icon: GraduationCap,
      links: links.filter((l) =>
        [
          "students",
          "classes",
          "subjects",
          "teachers",
          "exams",
          "classTests",
        ].includes(l.key),
      ),
    },
    {
      id: "operations",
      titleKey: "operations" as NavKey,
      icon: ClipboardList,
      links: links.filter((l) =>
        [
          "attendance",
          "teacherCheckin",
          "leaveRequests",
          "ibadah",
          "bestPerformance",
        ].includes(l.key),
      ),
    },
    {
      id: "finance",
      titleKey: "financeExtras" as NavKey,
      icon: CreditCard,
      links: links.filter((l) =>
        [
          "fees",
          "feeTypes",
          "idCards",
          "socialFrames",
          "posters",
          "artsfest",
        ].includes(l.key),
      ),
    },
    {
      id: "settings",
      titleKey: "settings" as NavKey,
      icon: Settings,
      links: links.filter((l) => ["config", "profile","holidays","academicYears"].includes(l.key)),
    },
  ];
};

function getLinksByRole(
  role: string,
  actorType?: string,
  hasActiveClient?: boolean,
): NavLink[] {
  if (actorType === "SUPER_ADMIN" && !hasActiveClient) return superAdminLinks;
  if (!hasActiveClient) {
    if (actorType === "SALES_EXECUTIVE") {
      return [
        { href: "/admin", icon: LayoutDashboard, key: "dashboard" as NavKey },
        { href: "/admin/crm-ai/leads", icon: Target, key: "crmAiLeads" as NavKey },
        { href: "/admin/crm-ai/whatsapp", icon: MessageSquare, key: "crmAiWhatsapp" as NavKey },
        { href: "/admin/crm-ai/campaigns", icon: Zap, key: "crmAiAutomations" as NavKey },
        { href: "/admin/crm-ai/unanswered", icon: AlertCircle, key: "crmAiUnanswered" as NavKey },
        { href: "/admin/crm/districts", icon: MapPin, key: "districts" as NavKey },
        { href: "/admin/profile", icon: UserCircle2, key: "profile" as NavKey },
      ];
    }
    if (actorType === "SALES_MANAGER") {
      return [
        { href: "/admin", icon: LayoutDashboard, key: "dashboard" as NavKey },
        { href: "/admin/crm-ai/leads", icon: Target, key: "crmAiLeads" as NavKey },
        { href: "/admin/crm-ai/whatsapp", icon: MessageSquare, key: "crmAiWhatsapp" as NavKey },
        { href: "/admin/crm-ai/campaigns", icon: Zap, key: "crmAiAutomations" as NavKey },
        { href: "/admin/crm-ai/unanswered", icon: AlertCircle, key: "crmAiUnanswered" as NavKey },
        {
          href: "/admin/crm/districts",
          icon: MapPin,
          key: "districts" as NavKey,
        },
        { href: "/admin/profile", icon: UserCircle2, key: "profile" as NavKey },
      ];
    }
    if (
      actorType === "MARKETING_MANAGER" ||
      actorType === "TECHNICAL_MANAGER"
    ) {
      return [
        { href: "/admin", icon: LayoutDashboard, key: "dashboard" as NavKey },
        { href: "/admin/crm-ai/leads", icon: Target, key: "crmAiLeads" as NavKey },
        { href: "/admin/crm/districts", icon: MapPin, key: "districts" as NavKey },
        { href: "/admin/profile", icon: UserCircle2, key: "profile" as NavKey },
      ];
    }
    if (actorType === "SUPPORT_EXECUTIVE") {
      return [
        { href: "/admin", icon: LayoutDashboard, key: "dashboard" as NavKey },
        { href: "/admin/crm-ai/leads", icon: Target, key: "crmAiLeads" as NavKey },
        { href: "/admin/crm/districts", icon: MapPin, key: "districts" as NavKey },
        { href: "/admin/profile", icon: UserCircle2, key: "profile" as NavKey },
      ];
    }
    if (actorType === "IMPLEMENTATION_SPECIALIST") {
      return [
        { href: "/admin", icon: LayoutDashboard, key: "dashboard" as NavKey },
        { href: "/admin/crm-ai/leads", icon: Target, key: "crmAiLeads" as NavKey },
        { href: "/admin/crm/districts", icon: MapPin, key: "districts" as NavKey },
        { href: "/admin/profile", icon: UserCircle2, key: "profile" as NavKey },
      ];
    }
    if (actorType === "CUSTOMER_SUCCESS_MANAGER") {
      return [
        { href: "/admin", icon: LayoutDashboard, key: "dashboard" as NavKey },
        { href: "/admin/crm-ai/leads", icon: Target, key: "crmAiLeads" as NavKey },
        { href: "/admin/crm-ai/whatsapp", icon: MessageSquare, key: "crmAiWhatsapp" as NavKey },
        { href: "/admin/crm-ai/campaigns", icon: Zap, key: "crmAiAutomations" as NavKey },
        { href: "/admin/crm-ai/unanswered", icon: AlertCircle, key: "crmAiUnanswered" as NavKey },
        { href: "/admin/crm/districts", icon: MapPin, key: "districts" as NavKey },
        { href: "/admin/profile", icon: UserCircle2, key: "profile" as NavKey },
      ];
    }
    if (actorType === "FINANCE_EXECUTIVE") {
      return [
        { href: "/admin", icon: LayoutDashboard, key: "dashboard" as NavKey },
        { href: "/admin/crm/districts", icon: MapPin, key: "districts" as NavKey },
        { href: "/admin/profile", icon: UserCircle2, key: "profile" as NavKey },
      ];
    }
  }
  if (role === "admin") return adminLinks;
  if (role === "teacher") return teacherLinks;
  if (role === "committee") return committeeLinks;
  return parentLinks;
}

function useSlugPrefix(): string {
  const { pathname } = useLocation();
  const match = pathname.match(/^\/m\/([^/]+)\//);
  return match ? `/m/${match[1]}` : "";
}

const ROOT_PATHS = ["/admin", "/teacher", "/parent", "/committee"];

const isLinkActive = (
  pathname: string,
  fullHref: string,
  slugPrefix: string,
  exact?: boolean,
) => {
  const normPath = pathname.replace(/\/$/, "");
  const normHref = fullHref.replace(/\/$/, "");

  if (exact) {
    return normPath === normHref;
  }

  const basePaths = ["/admin", "/teacher", "/parent", "/committee"];
  const basePathsWithSlug = slugPrefix
    ? basePaths.map((p) => `${slugPrefix}${p}`)
    : [];
  const allBasePaths = [...basePaths, ...basePathsWithSlug];

  if (allBasePaths.includes(normHref)) {
    return normPath === normHref;
  }
  return normPath === normHref || normPath.startsWith(normHref + "/");
};

export function Sidebar({
  isOpen,
  onClose,
}: {
  isOpen?: boolean;
  onClose?: () => void;
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { openMobile, setOpenMobile } = useSidebar();
  const { user, activeClientId, accessToken, logout } = useAuthStore();
  const { lang } = useLanguageStore();
  const slugPrefix = useSlugPrefix();
  const { data: clientConfig } = useClientConfig({
    clientId: activeClientId ?? "",
    token: accessToken ?? "",
  });

  const commConfig = {
    showCommitteeAttendance: clientConfig?.showCommitteeAttendance,
    showCommitteeTeacherCheckin: clientConfig?.showCommitteeTeacherCheckin,
  };
  const disabledModules = clientConfig?.disabledParentModules ?? [];

  const activeRef = useRef<HTMLAnchorElement>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardingRole, setOnboardingRole] = useState<"parent" | "teacher" | "admin" | null>(null);
  const [onboardingSlug, setOnboardingSlug] = useState("");
  const previousMobileOpen = useRef(openMobile);

  useEffect(() => {
    if (isOpen !== undefined) setOpenMobile(isOpen);
  }, [isOpen, setOpenMobile]);

  useEffect(() => {
    if (previousMobileOpen.current && !openMobile) onClose?.();
    previousMobileOpen.current = openMobile;
  }, [openMobile, onClose]);

  useEffect(() => {
    if (activeRef.current) {
      activeRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [pathname]);

  const isSuperAdmin = user?.actorType === "SUPER_ADMIN";
  const hasActiveClient = !!activeClientId;
  const isSuperAdminPortal = isSuperAdmin && !hasActiveClient;
  const isClientAdminView = Boolean(user && (
    (user.role === "admin" && !isSuperAdmin) ||
    (isSuperAdmin && hasActiveClient)
  ));

  const isCategorizedView = isClientAdminView || isSuperAdminPortal;

  const categories = !user
    ? []
    : isSuperAdminPortal
      ? getSuperAdminCategories(user.role, user.actorType)
      : isClientAdminView
        ? getAdminCategories(user.role, user.actorType)
      : [];

  if (!user) return null;

  let flatLinks = getLinksByRole(user.role, user.actorType, hasActiveClient);
  flatLinks = insertArtsfestLink(flatLinks, user.role, user.actorType);

  if (user.role === "committee") {
    flatLinks = flatLinks.filter((l) => {
      if (
        l.key === "attendance" &&
        commConfig.showCommitteeAttendance === false
      )
        return false;
      if (
        l.key === "teacherCheckin" &&
        commConfig.showCommitteeTeacherCheckin === false
      )
        return false;
      return true;
    });
  }
  if (user.actorType === "PARENT") {
    flatLinks = flatLinks.filter((l) => !disabledModules.includes(l.key));
  }

  const handleLinkClick = () => {
    onClose?.();
  };

  const profileHref = `${slugPrefix}/${user.role}/profile`;
  const sessionCount = Object.keys(useAuthStore.getState().sessions).length;
  const openNewSession = () => {
    setProfileMenuOpen(false);
    setOnboardingRole(null);
    setOnboardingSlug("");
    setOnboardingOpen(true);
  };

  const renderLink = (l: NavLink) => {
    const Icon = l.icon;
    const isCheckin = l.key === "checkin";
    const fullHref = l.isExternal
      ? l.href
      : slugPrefix
        ? `${slugPrefix}${l.href}`
        : l.href;
    const active =
      !l.isExternal && isLinkActive(pathname, fullHref, slugPrefix, l.exact);

    if (l.isExternal) {
      return (
        <SidebarMenuItem key={l.href}>
          <SidebarMenuButton
            className="text-[16px] text-gray-400 hover:bg-gray-100 hover:text-gray-700 [&>svg]:!size-4 [&>svg]:!text-current"
            render={
              <a
                href={fullHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleLinkClick}
              />
            }
          >
            <Icon />
            <span className="leading-tight">{t("nav", l.key, lang)}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    }

    return (
      <SidebarMenuItem key={l.href}>
        <SidebarMenuButton
          render={
            <Link
              to={fullHref}
              onClick={handleLinkClick}
              ref={active ? activeRef : undefined}
            />
          }
          isActive={active}
          className={cn(
            "text-[15px] items-center text-gray-400 hover:bg-gray-100 hover:text-gray-700 [&>svg]:!size-4 [&>svg]:!text-current",
            active && "data-active:bg-linear-160 data-active:from-secondary data-active:to-transparent data-active:text-primary-700",
          )}
        >
          <Icon />
          <span className="leading-[14px]">{t("nav", l.key, lang)}</span>
          {isCheckin && !active && (
            <span className="ml-auto size-2 rounded-full bg-primary-500 animate-pulse" />
          )}
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  return (
    <>
      <ShadSidebar
        collapsible="offcanvas"
        className="border-r border-gray-200 bg-[#fafafa] text-gray-800"
      >
        <SidebarHeader className="  p-4 pb-2">
          <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/icons/icon.svg"
              alt="Smart Madrasa"
              className="w-8 h-8 shrink-0"
            />
            <div className="min-w-0">
              <p className="truncate font-bold text-gray-900 text-sm leading-tight">
                {t("common", "appName", lang)}
              </p>
              <p className="truncate text-xs text-gray-500">
                {clientConfig?.name || user.madrasaName || user.tenantSlug || t("common", "madrasa", lang)}
              </p>
            </div>
          </div>
          {isOpen && (
            <Button
              onClick={() => {
                setOpenMobile(false);
                onClose?.();
              }}
              variant="ghost"
              size="icon"
              className="shrink-0 text-gray-500 lg:hidden"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </Button>
          )}
          </div>
        </SidebarHeader>

        <SidebarContent className="gap-0 scrollbar-thin">
          <div className="border-b border-gray-200 px-4 py-3 lg:hidden">
            <div className="flex items-center gap-3 rounded-lg bg-primary-50 p-3">
            {user.photoUrl ? (
              <img
                src={user.photoUrl}
                alt="Profile"
                className="w-9 h-9 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-9 h-9 bg-primary-600 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0">
                {user.name.charAt(0)}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm  text-gray-900 truncate">{user.name}</p>
              <p className="text-xs text-primary-700 capitalize">
                {isSuperAdmin
                  ? "Super Admin"
                  : user.role === "committee"
                    ? lang === "ml"
                      ? "കമ്മിറ്റി"
                      : "Committee"
                    : t(
                        "common",
                        user.role as "admin" | "teacher" | "parent",
                        lang,
                      )}
              </p>
            </div>
          </div>
          </div>

          {isCategorizedView ? (
            <div className="py-2">
              {categories.map((cat) => {
                const hasActiveLink = cat.links.some((link) => {
                  const href = link.isExternal
                    ? link.href
                    : slugPrefix
                      ? `${slugPrefix}${link.href}`
                      : link.href;
                  return (
                    !link.isExternal &&
                    isLinkActive(pathname, href, slugPrefix, link.exact)
                  );
                });

                return (
                  <Collapsible
                    key={cat.id}
                    defaultOpen={hasActiveLink}
                    className="group/collapsible"
                  >
                    <SidebarGroup className="gap-0 px-2 py-1">
                      <SidebarGroupLabel
                        render={<CollapsibleTrigger />}
                        className="h-7 w-full cursor-pointer justify-between px-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                      >
                        <span>{t("nav", cat.titleKey, lang)}</span>
                        <ChevronDown className="ml-auto h-3.5 w-3.5 transition-transform group-data-open/collapsible:rotate-180" />
                      </SidebarGroupLabel>
                      <CollapsibleContent className="w-full overflow-hidden data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0">
                        <SidebarGroupContent>
                          <SidebarMenu className="gap-y-1">
                            {cat.links.map(renderLink)}
                          </SidebarMenu>
                        </SidebarGroupContent>
                      </CollapsibleContent>
                    </SidebarGroup>
                  </Collapsible>
                );
              })}
            </div>
          ) : (
            <SidebarGroup className="px-2 py-2">
              <SidebarGroupContent>
                <SidebarMenu className="gap-y-1">
                  {flatLinks.map(renderLink)}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}
        </SidebarContent>

        <SidebarFooter className="gap-0 p-0">
          <div className="border-b border-gray-100 bg-gray-50 px-4 py-2 lg:hidden">
            <div className="flex items-center justify-between gap-2 px-3 py-1">
              <span className="text-xs uppercase tracking-wider text-gray-400">
                {lang === "ml" ? "ഭാഷ" : "Language"}
              </span>
              <LanguageSwitcher />
            </div>
          </div>
          <div className="border-b border-gray-100 p-3 lg:hidden">
            <Button
              onClick={() => {
                logout();
              }}
              size={"lg"}
              className=" w-full rounded-full"
            >
              <LogOut className="w-5 h-5" />
              {t("common", "signOut", lang)}
            </Button>
          </div>
          <div className="hidden p-3 lg:block">
            <button
              type="button"
              onClick={() => setProfileMenuOpen(true)}
              aria-label="Open profile menu"
              aria-expanded={profileMenuOpen}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <Avatar className="h-6 w-6 shrink-0">
                <AvatarImage src={user.photoUrl ?? undefined} />
                <AvatarFallback className="bg-primary-100 text-primary-700 text-[10px]">{user.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1 truncate font-medium text-gray-800">{user.name}</span>
            </button>
          </div>
        </SidebarFooter>
      </ShadSidebar>
      <ResponsivePopover
        open={profileMenuOpen}
        onOpenChange={setProfileMenuOpen}
        popoverSide="top"
        compact
        showCloseButton={false}
        contentClassName="w-[280px] p-2"
      >
        <div className="flex items-center gap-3 border-b border-gray-100 px-2 py-3">
          <Avatar className="h-10 w-10 shrink-0">
            <AvatarImage src={user.photoUrl ?? undefined} />
            <AvatarFallback className="bg-primary-100 text-primary-700">{user.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900">{user.name}</p>
            <p className="truncate text-xs text-gray-500">{user.email || user.phone || user.role}</p>
          </div>
        </div>
        <div className="space-y-1 py-2">
          <Link to={profileHref} onClick={() => setProfileMenuOpen(false)} className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100">
            <Settings className="h-4 w-4" />{lang === "ml" ? "പ്രൊഫൈൽ ക്രമീകരണങ്ങൾ" : "Profile settings"}
          </Link>
          {sessionCount > 1 && <button type="button" onClick={() => { setProfileMenuOpen(false); navigate("/"); }} className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100"><Users className="h-4 w-4" />{lang === "ml" ? "പ്രൊഫൈൽ മാറ്റുക" : "Switch profile"}</button>}
          <button type="button" onClick={openNewSession} className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100"><User className="h-4 w-4" />{lang === "ml" ? "പുതിയ പ്രൊഫൈൽ" : "New profile"}</button>
          <button type="button" onClick={() => { setProfileMenuOpen(false); logout(); }} className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"><LogOut className="h-4 w-4" />{lang === "ml" ? "പുറത്തുകടക്കുക" : "Sign out"}</button>
        </div>
      </ResponsivePopover>
      <OnboardingDrawer
        open={onboardingOpen}
        onOpenChange={setOnboardingOpen}
        role={onboardingRole}
        setRole={setOnboardingRole}
        slug={onboardingSlug}
        activeSlug={user.tenantSlug}
        setSlug={setOnboardingSlug}
        onClearSlug={() => { setOnboardingSlug(""); setOnboardingRole(null); }}
        onSubmit={(event) => {
          event.preventDefault();
          const selectedSlug = user.tenantSlug || onboardingSlug;
          if (onboardingRole && selectedSlug.trim()) {
            setOnboardingOpen(false);
            navigate(`/m/${selectedSlug.trim().toLowerCase()}/${onboardingRole}/login`);
          }
        }}
      />
    </>
  );
}

export function BottomNav({ onOpenMenu }: { onOpenMenu?: () => void }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, activeClientId, accessToken, logout } =
    useAuthStore();
  const { lang } = useLanguageStore();
  const [moreOpen, setMoreOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardingRole, setOnboardingRole] = useState<
    "parent" | "teacher" | "admin" | null
  >(null);
  const [onboardingSlug, setOnboardingSlug] = useState("");
  const slugPrefix = useSlugPrefix();
  const { data: clientConfig } = useClientConfig({
    clientId: activeClientId ?? "",
    token: accessToken ?? "",
  });

  const commConfig = {
    showCommitteeAttendance: clientConfig?.showCommitteeAttendance,
    showCommitteeTeacherCheckin: clientConfig?.showCommitteeTeacherCheckin,
  };
  const disabledModules = clientConfig?.disabledParentModules ?? [];

  if (!user) return null;

  const isSuperAdmin = user.actorType === "SUPER_ADMIN";
  const hasActiveClient = !!activeClientId;

  let allLinks = getLinksByRole(user.role, user.actorType, hasActiveClient);
  allLinks = insertArtsfestLink(allLinks, user.role, user.actorType);

  if (user.role === "committee") {
    allLinks = allLinks.filter((l) => {
      if (
        l.key === "attendance" &&
        commConfig.showCommitteeAttendance === false
      )
        return false;
      if (
        l.key === "teacherCheckin" &&
        commConfig.showCommitteeTeacherCheckin === false
      )
        return false;
      return true;
    });
  }
  if (user.actorType === "PARENT") {
    allLinks = allLinks.filter((l) => !disabledModules.includes(l.key));
  }

  const showMore = allLinks.length > 3;
  const links = showMore ? allLinks.slice(0, 3) : allLinks;
  const moreLinks = showMore ? allLinks : [];
  const sessionCount = Object.keys(useAuthStore.getState().sessions).length;
  const profileHref = `/${user.role}/profile`;

  const openNewSession = () => {
    setOnboardingRole(null);
    setOnboardingSlug("");
    setOnboardingOpen(true);
  };

  const renderMoreLink = (l: (typeof allLinks)[number]) => {
    const fullHref = l.isExternal
      ? l.href
      : slugPrefix
        ? `${slugPrefix}${l.href}`
        : l.href;

    const active =
      !l.isExternal && isLinkActive(pathname, fullHref, slugPrefix);
    const Icon = l.icon;
    const className = cn(
      "flex  items-center justify-left gap-3 rounded-lg p-2 px-3 text-gray-500 text-[16px]    transition-colors  ",
      active
        ? "bg-linear-160 from-secondary to-transparent text-primary-700"
        : "bg-white   hover:bg-gray-50",
    );
    return l.isExternal ? (
      <a
        key={l.href}
        href={fullHref}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        onClick={() => setMoreOpen(false)}
      >
        <Icon className="h-5 w-5 shrink-0  " />
        <span className="leading-tight">{t("nav", l.key, lang)}</span>
      </a>
    ) : (
      <Link
        key={l.href}
        to={fullHref}
        className={className}
        onClick={() => setMoreOpen(false)}
      >
        <Icon
          className={cn(
            "h-5 w-5 shrink-0 *:stroke-[1.5px]",
            active ? "text-primary-600" : "",
          )}
        />
        <span className="leading-tight">{t("nav", l.key, lang)}</span>
      </Link>
    );
  };

  return (
    <>
      <nav className="lg:hidden fixed bottom-0 left-1/2 py-1 pb-4  w-full rounded-t-2xl -translate-x-1/2 z-30   border border-white/60 bg-white/85 shadow-[0_8px_30px_rgba(15,67,45,0.12)] backdrop-blur-xl supports-[backdrop-filter]:bg-white/70 pb-safe">
        <div className="flex items-stretch justify-center gap-2 px-0">
          {links.map((l) => {
            const fullHref = l.isExternal
              ? l.href
              : slugPrefix
                ? `${slugPrefix}${l.href}`
                : l.href;
            const active =
              !l.isExternal && isLinkActive(pathname, fullHref, slugPrefix);
            const Icon = l.icon;

            if (l.isExternal) {
              return (
                <a
                  key={l.href}
                  href={fullHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 py-2.5 px-1 relative transition-all active:scale-95 text-gray-400",
                  )}
                >
                  <div className="flex items-center justify-center rounded-xl w-10 h-7">
                    <Icon className="w-5 h-5 shrink-0  text-primary-600" />
                  </div>
                  <span className="text-[12px]  leading-none">
                    {t("nav", l.key, lang)}
                  </span>
                </a>
              );
            }

            return (
              <Link
                key={l.href}
                to={fullHref}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 p-2 relative transition-all active:scale-95",
                  active ? "text-primary-600" : "text-gray-400",
                )}
              >
                {/* {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-primary-500 rounded-full" />
                )} */}
                <div
                  className={cn(
                    "flex items-center justify-center rounded-xl w-12 transition-all",
                    active ? " " : "",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-5 shrink-0 *:stroke-[1.5px]",
                      active && " ",
                    )}
                  />
                </div>
                <span
                  className={cn(
                    "text-[11px] mt-1  leading-none text-center",
                    active ? "text-primary-600" : "text-gray-400",
                  )}
                >
                  {t("nav", l.key, lang)}
                </span>
              </Link>
            );
          })}

          {showMore && (
            <div
              onClick={() => setMoreOpen(true)}
              className={cn(
                "flex flex-col w-12 items-center  justify-center gap-2 p-2 relative transition-all active:scale-95  text-gray-400",
              )}
            >
              <Shapes className="w-5 h-5 shrink-0 *:stroke-[1.5px]" />
              <span className="text-[11px]  leading-none">
                {lang === "ml" ? "കൂടുതൽ" : "Menu"}
              </span>
            </div>
          )}

          {isSuperAdmin && !hasActiveClient && !showMore && (
            <Button
              onClick={() => {
                logout();
              }}
              className="flex flex-col items-center justify-center gap-1 py-2.5 px-1 relative transition-all active:scale-95 text-red-400"
            >
              <div className="flex items-center justify-center rounded-xl w-10 h-7">
                <LogOut className="w-5 h-5 shrink-0" />
              </div>
              <span className="text-[12px]  leading-none">Logout</span>
            </Button>
          )}
        </div>
      </nav>
      <ResponsivePopover
        showCloseButton={false}
        open={moreOpen}
        onOpenChange={(open) => {
          setMoreOpen(open);
        }}
        data-swipe-direction="bottom"
        // title={lang === "ml" ? "കൂടുതൽ" : "More"}
        // description={
        //   lang === "ml" ? "നാവിഗേഷൻ ഓപ്ഷനുകൾ" : "All navigation options"
        // }

        
      >
        <>
          <ButtonGroup
            orientation="vertical"
            style={{ gap: 0 }}
            className="w-full rounded-lg border mt-4 border-gray-200"
          >
            <div className="flex items-center gap-3 p-2 px-3">
              <Link
                to={profileHref}
                onClick={() => setMoreOpen(false)}
                className="flex min-w-0 flex-1 items-center gap-3"
              >
                <Avatar size="lg">
                  <AvatarImage src={user.photoUrl!} />
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {user.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-gray-900">
                    {user.name}
                  </span>
                  <span className="block truncate text-xs capitalize text-gray-700">
                    {user.role}
                  </span>
                </span>
              </Link>
              <LanguageSwitcher />
            </div>
            <ButtonGroup className="w-full mt-2 p-1">
              {sessionCount > 1 && (
                <Button size="sm"  variant="outline" className="border-gray-200 rounded-t-0! min-w-0 flex-1  " onClick={() => {
                  setMoreOpen(false);
                  navigate("/");
                }}>
                  <Users className="h-4 w-4 shrink-0" />
                  {lang === "ml" ? "സെഷൻ മാറ്റുക" : "Switch"}
                </Button>
              )}
              <Button  size="sm" variant="outline" className="border-gray-200 rounded-t-0! min-w-0 flex-1  " onClick={() => {
                setMoreOpen(false);
                openNewSession();
              }}>
                <span className="text-lg leading-none">+</span>
                {lang === "ml" ? "സെഷൻ ചേർക്കുക" : "New"}
              </Button>
              <Button size="sm"  variant="outline" className="border-gray-200 rounded-t-0! min-w-0 flex-1  " onClick={() => {
                setMoreOpen(false);
                logout();
              }}>
                <LogOut className="h-4 w-4 shrink-0" />
                {lang === "ml" ? "പുറത്തുകടക്കുക" : "Sign out"}
              </Button>
            </ButtonGroup>
          </ButtonGroup>

          <div className="grid grid-cols-1 gap-2 py-3 sm:grid-cols-1 max-h-[70dvh] overflow-auto">
            {moreLinks.map(renderMoreLink)}
          </div>
        </>
      </ResponsivePopover>
      <OnboardingDrawer
        open={onboardingOpen}
        onOpenChange={setOnboardingOpen}
        role={onboardingRole}
        setRole={setOnboardingRole}
        slug={onboardingSlug}
        activeSlug={user.tenantSlug}
        setSlug={setOnboardingSlug}
        onClearSlug={() => {
          setOnboardingSlug("");
          setOnboardingRole(null);
        }}
        onSubmit={(event) => {
          event.preventDefault();
          const selectedSlug = user.tenantSlug || onboardingSlug;
          if (onboardingRole && selectedSlug.trim()) {
            setOnboardingOpen(false);
            navigate(
              `/m/${selectedSlug.trim().toLowerCase()}/${onboardingRole}/login`,
            );
          }
        }}
      />
    </>
  );
}
