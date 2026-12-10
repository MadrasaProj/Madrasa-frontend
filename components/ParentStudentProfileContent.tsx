import { useRef, useState } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useAvatarCropper } from "@/hooks/useAvatarCropper";
import { ParentStudentSwitcher } from "@/components/ParentStudentSwitcher";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Input } from "@/components/ui/input";
import { ResponsivePopover } from "@/components/ui/responsivePopover";
import { Textarea } from "@/components/ui/textarea";
import { DrawerSelector } from "@/components/DrawerSelector";
import { StudentAvatar } from "@/components/teacher/StudentAvatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useStudentProfileV2,
  useUpdateStudent,
  useUploadStudentPhoto,
} from "@/lib/queries";
import { useStudentAttendance } from "@/lib/queries";
import { useAuthStore } from "@/store/auth";
import { useLanguageStore } from "@/store/language";
import { t } from "@/lib/i18n";
import { motion } from "framer-motion";
import { Icon } from "@iconify/react";
import {
  User,
  Loader2,
  Upload,
  CheckCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageSkeleton } from "@/components/ui/Skeleton";

export function ParentStudentProfileContent({
  onBack,
}: {
  onBack?: () => void;
}) {
  const navigate = useNavigate();
  const { lang } = useLanguageStore();
  const {
    user,
    accessToken,
    activeClientId,
    activeStudentId,
    setActiveStudent,
  } = useAuthStore();

  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    dateOfBirth: "",
    address: "",
    bloodGroup: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    medicalNotes: "",
  });
  const [editTab, setEditTab] = useState("details");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const { crop: cropAvatar, modal: avatarCropperModal } = useAvatarCropper();

  const students = user?.accessibleStudents ?? [];
  const ids = user?.accessibleStudentIds ?? [];
  const studentId = activeStudentId ?? ids[0];

  const cid = activeClientId ?? "";
  const token = accessToken ?? "";

  const { data: student, isLoading: loadingStudent } = useStudentProfileV2(
    { clientId: cid, token },
    studentId ?? "",
  );
  const { data: attendance } = useStudentAttendance(
    { clientId: cid, token },
    studentId ?? "",
    user?.defaultAcademicYearId
      ? { academicYearId: user.defaultAcademicYearId, take: 365 }
      : { take: 365 },
  );

  const updateMutation = useUpdateStudent({ clientId: cid, token });
  const photoMutation = useUploadStudentPhoto({ clientId: cid, token });

  const loading = loadingStudent && !student;

  const switchStudent = (id: string) => {
    setActiveStudent(id);
  };

  const openEdit = () => {
    if (!student) return;
    setEditForm({
      dateOfBirth: student.dateOfBirth?.slice(0, 10) ?? "",
      address: student.address ?? "",
      bloodGroup: student.bloodGroup ?? "",
      emergencyContactName: student.emergencyContactName ?? "",
      emergencyContactPhone: student.emergencyContactPhone ?? "",
      medicalNotes: student.medicalNotes ?? "",
    });
    setEditTab("details");
    setShowEdit(true);
  };

  const handleSave = async () => {
    if (!student) return;
    const payload: Record<string, any> = {
      dateOfBirth: editForm.dateOfBirth || undefined,
      address: editForm.address,
    };
    for (const [key, value] of Object.entries(editForm)) {
      if (key !== "dateOfBirth" && key !== "address" && value) payload[key] = value;
    }
    try {
      await updateMutation.mutateAsync({ studentId: student.id, data: payload });
      setShowEdit(false);
      toast.success(t("parentPages", "profileUpdated", lang));
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to update");
    }
  };

  const handleAvatarUpload = async (file: File) => {
    if (!student) return;
    try {
      await photoMutation.mutateAsync({ studentId: student.id, file });
      setAvatarPreview(null);
      toast.success(t("parentPages", "photoUpdated", lang));
    } catch (e: any) {
      toast.error(e?.message ?? "Photo upload failed");
    }
  };

  if (loading) {
    return (
      <PageSkeleton />
    );
  }

  if (!student) {
    return (
      <>
        <div className="text-center py-20 text-gray-400">
          <User className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-semibold text-lg">{t("parentPages", "noStudentSelected", lang)}</p>
          <button
            onClick={() => onBack ? onBack() : navigate(-1)}
            className="mt-4 text-primary-600 font-semibold text-sm underline"
          >
            {t("parentPages", "goBack", lang)}
          </button>
        </div>
      </>
    );
  }

  const studentName =
    students.find((s) => s.id === studentId)?.name ?? student.name;

  const attTotal = attendance?.workingDays ?? attendance?.total ?? 0;
  const attPresent = attendance?.summary?.PRESENT ?? 0;
  const attAbsent = attendance?.summary?.ABSENT ?? 0;
  const attLate = attendance?.summary?.LATE ?? 0;
  const attPct = attendance?.rate
    ?? (attTotal > 0 ? Math.min(100, Math.round((attPresent / attTotal) * 100)) : 0);

  const labelCls = "block text-xs font-semibold text-gray-600 mb-1.5";

  return (
    <>
    <div className="">
      {/* Active student */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center px-4 pb-5 pt-5 text-center md:pt-7"
      >
        <StudentAvatar name={student.name} gender={student.gender ?? undefined} photoUrl={student.photoUrl} size="lg" className="size-20 md:size-24" />
        <h2 className="mt-3 max-w-full break-words text-xl font-bold leading-tight md:text-2xl">
          {studentName}
        </h2>
        <p className="mt-1 text-xs font-medium text-gray-600 md:text-sm">
          {student.class?.name ?? t("parentPages", "classInfoLabel", lang)}
          <span className="mx-2 text-gray-400">·</span>
          {t("parentPages", "admissionNoLabel", lang)} {student.adno}
        </p>
        <Button
          type="button"
          onClick={openEdit}
          size="lg"
          variant="default"
          className="mt-4 rounded-full"
        >
          {t("parentPages", "editStudentBtn", lang)}
        </Button>
      </motion.div>

      {/* Student switcher */}
      <section className="mb-5 border-b border-gray-100 px-1 pb-4 pt-1 text-gray-900">
        <ParentStudentSwitcher
          studentIds={ids}
          students={students}
          activeStudentId={studentId ?? null}
          activeStudent={student}
          onSelectStudent={switchStudent}
        />
      </section>

      {/* Student details */}
      <section className="mb-5 px-1">
        <h3 className="mb-3 text-lg font-semibold text-gray-900">{t("parentPages", "studentDetailsLabel", lang)}</h3>
        <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
          {[
            { icon: "tabler:hash", label: t("parentPages", "admissionNoLabel", lang), value: student.adno },
            {
              icon: "tabler:school",
              label: t("parentPages", "classInfoLabel", lang),
              value: student.class?.name ?? "—",
            },
            {
              icon: "tabler:user",
              label: t("parentPages", "genderLabel", lang),
              value: student.gender === "FEMALE"
                ? t("parentPages", "girlLabel", lang)
                : t("parentPages", "boyLabel", lang),
            },
            {
              icon: "tabler:circle-check",
              label: t("parentPages", "statusLabel", lang),
              value: student.status,
            },
            ...(student.dateOfBirth
              ? [
                  {
                    icon: "tabler:calendar-event",
                    label: t("parentPages", "dateOfBirthLabel", lang),
                    value: new Date(student.dateOfBirth).toLocaleDateString(
                      "en-GB",
                    ),
                  },
                ]
              : []),
            ...(student.guardianName
              ? [
                  {
                    icon: "tabler:user-heart",
                    label: t("parentPages", "guardianLabel", lang),
                    value: `${student.guardianName} (${student.relationToStudent ?? "guardian"})`,
                  },
                ]
              : []),
            ...(student.parentPhone
              ? [
                  {
                    icon: "tabler:phone",
                    label: t("parentPages", "parentPhoneLabel", lang),
                    value: student.parentPhone,
                  },
                ]
              : []),
            ...(student.bloodGroup
              ? [
                  {
                    icon: "tabler:droplet",
                    label: t("parentPages", "bloodGroupLabel", lang),
                    value: student.bloodGroup,
                  },
                ]
              : []),
            ...(student.address || student.city
              ? [
                  {
                    icon: "tabler:map-pin",
                    label: t("parentPages", "addressLabel", lang),
                    value: [student.address, student.city, student.state]
                      .filter(Boolean)
                      .join(", "),
                  },
                ]
              : []),
            ...(student.emergencyContactName
              ? [
                  {
                    icon: "tabler:alert-circle",
                    label: t("parentPages", "emergencyContactLabel", lang),
                    value: `${student.emergencyContactName}${student.emergencyContactPhone ? ` (${student.emergencyContactPhone})` : ""}`,
                  },
                ]
              : []),
            ...(student.accademicYear
              ? [
                  {
                    icon: "tabler:calendar-stats",
                    label: t("parentPages", "academicYearLabel", lang),
                    value: student.accademicYear.name,
                  },
                ]
              : []),
          ].map(({ icon, label, value }) => (
            <div
              key={label}
              className="flex min-w-0 items-start gap-3 border-b border-gray-100 py-3 last:border-b-0"
            >
              <Icon icon={icon} className="mt-0.5 size-6 shrink-0 text-primary-400 *:stroke-[1.2px]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-gray-500">{label}</p>
                <p className="mt-0.5 break-words text-sm font-semibold text-gray-900">
                  {String(value)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Attendance */}
      

      

      {/* Edit profile */}
      <ResponsivePopover
        open={showEdit}
        onOpenChange={setShowEdit}
        desktopView="right-drawer"
        title={t("parentPages", "editStudent", lang)}
        description={student.name}
        
        footer={
          <div className="border-t border-gray-100 bg-white p-4">
            <ButtonGroup className="w-full [&>button]:flex-1">
              <Button type="button" variant="outline" size="lg" onClick={() => setShowEdit(false)}>
                {t("parentPages", "cancelLabel", lang)}
              </Button>
              <Button type="button" size="lg" onClick={handleSave} disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("parentPages", updateMutation.isPending ? "savingLabel" : "saveChanges", lang)}
              </Button>
            </ButtonGroup>
          </div>
        }
      >
        <Tabs value={editTab} onValueChange={setEditTab} className="pb-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="details">Student details</TabsTrigger>
            <TabsTrigger value="health">Health & emergency</TabsTrigger>
          </TabsList>
          <TabsContent value="details" className="space-y-6 pt-4">
          <section>
            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-700">
              {t("parentPages", "photoSection", lang)}
            </p>
            <div className="flex items-center gap-4">
              <StudentAvatar name={student.name} gender={student.gender ?? undefined} photoUrl={avatarPreview ?? student.photoUrl} size="lg" className="size-20 rounded-xl" />
              <Input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                disabled={photoMutation.isPending}
                className="hidden"
                onChange={async (e) => {
                  const source = e.target.files?.[0];
                  e.target.value = "";
                  if (!source) return;
                  const file = await cropAvatar(source);
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => setAvatarPreview(reader.result as string);
                  reader.readAsDataURL(file);
                  await handleAvatarUpload(file);
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={photoMutation.isPending}
                onClick={() => photoInputRef.current?.click()}
              >
                {photoMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {t("parentPages", photoMutation.isPending ? "uploadingLabel" : "choosePhoto", lang)}
              </Button>
            </div>
          </section>

          <section className="space-y-4 border-t border-gray-100 pt-5">
            <div>
              <label htmlFor="student-date-of-birth" className={labelCls}>{t("parentPages", "dateOfBirthLabel", lang)}</label>
              <Input id="student-date-of-birth" type="date" size="lg" value={editForm.dateOfBirth} onChange={(e) => setEditForm((form) => ({ ...form, dateOfBirth: e.target.value }))} />
            </div>
            <div>
              <label htmlFor="student-address" className={labelCls}>{t("parentPages", "addressLabel", lang)}</label>
              <Textarea id="student-address" value={editForm.address} onChange={(e) => setEditForm((form) => ({ ...form, address: e.target.value }))} placeholder="Street address" />
            </div>
          </section>
          </TabsContent>

          <TabsContent value="health" className="space-y-6 pt-4">
          <section>
            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-amber-700">
              {t("parentPages", "healthEmergency", lang)}
            </p>
            <div className="space-y-4">
              <div>
                <p className={labelCls}>{t("parentPages", "bloodGroupLabel", lang)}</p>
                <DrawerSelector
                  title={t("parentPages", "bloodGroupLabel", lang)}
                  value={editForm.bloodGroup}
                  onChange={(bloodGroup) => setEditForm((form) => ({ ...form, bloodGroup }))}
                  placeholder="— Select —"
                  options={[
                    { value: "", label: "— Select —" },
                    ...["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((group) => ({ value: group, label: group })),
                  ]}
                  className="min-h-11"
                />
              </div>
              <div>
                <label htmlFor="student-emergency-name" className={labelCls}>
                  {t("parentPages", "emergencyContactLabel", lang)}
                </label>
                <Input
                  id="student-emergency-name"
                  size="lg"
                  value={editForm.emergencyContactName}
                  onChange={(e) => setEditForm((form) => ({ ...form, emergencyContactName: e.target.value }))}
                  placeholder="Emergency contact person"
                />
              </div>
              <div>
                <label htmlFor="student-emergency-phone" className={labelCls}>
                  {t("parentPages", "parentPhoneLabel", lang)}
                </label>
                <Input
                  id="student-emergency-phone"
                  type="tel"
                  size="lg"
                  value={editForm.emergencyContactPhone}
                  onChange={(e) => setEditForm((form) => ({ ...form, emergencyContactPhone: e.target.value }))}
                  placeholder="10-digit mobile"
                />
              </div>
              <div>
                <label htmlFor="student-medical-notes" className={labelCls}>
                  {t("parentPages", "medicalNotes", lang)}
                </label>
                <Textarea
                  id="student-medical-notes"
                  rows={2}
                  value={editForm.medicalNotes}
                  onChange={(e) => setEditForm((form) => ({ ...form, medicalNotes: e.target.value }))}
                  placeholder="Allergies, conditions, notes"
                  className="resize-none"
                />
              </div>
            </div>
          </section>
          </TabsContent>
        </Tabs>
      </ResponsivePopover>
    </div>
    {avatarCropperModal}
    </>
  );
}
