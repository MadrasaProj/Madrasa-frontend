import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Copy,
  Check,
  MessageCircle,
  CheckCircle2,
  Languages,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export type CredentialsLanguage = "en" | "ml";

export interface CreatedMadrasaCredentials {
  madrasaName: string;
  slug: string;
  sadrUsername: string;
  sadrPassword: string;
  committeeUsername: string;
  committeePassword: string;
  autoCreateClassTeacher: boolean;
  teacherUsername?: string;
  teacherPassword?: string;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await Promise.race([
        navigator.clipboard.writeText(text),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Clipboard timeout")), 300),
        ),
      ]);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function buildMadrasaCredentialsText(
  credentials: CreatedMadrasaCredentials,
  lang: CredentialsLanguage,
  originOverride?: string,
): string {
  const origin =
    originOverride ??
    (typeof window !== "undefined" ? window.location.origin : "");

  const adminUrl = `${origin}/m/${credentials.slug}/admin`;
  const committeeUrl = `${origin}/m/${credentials.slug}/committee`;
  const teacherUrl = `${origin}/m/${credentials.slug}/teacher`;
  const parentUrl = `${origin}/m/${credentials.slug}/parent`;

  if (lang === "ml") {
    const lines: string[] = [
      `*സ്മാർട്ട് മദ്രസ — ${credentials.madrasaName}*`,
      `ലോഗിൻ വിവരങ്ങളും പോർട്ടൽ ലിങ്കുകളും:`,
      "",
      `🏫 *സദർ ഉസ്താദ് (അഡ്മിൻ) പോർട്ടൽ:*`,
      `ലിങ്ക്: ${adminUrl}`,
      `യൂസർനെയിം: ${credentials.sadrUsername}`,
      `പാസ്‌വേഡ്: ${credentials.sadrPassword}`,
      "",
      `🏛️ *കമ്മിറ്റി പോർട്ടൽ:*`,
      `ലിങ്ക്: ${committeeUrl}`,
      `യൂസർനെയിം: ${credentials.committeeUsername}`,
      `പാസ്‌വേഡ്: ${credentials.committeePassword || "—"}`,
      "",
      `👩‍🏫 *ടീച്ചർ (ഉസ്താദ്) പോർട്ടൽ:*`,
      `ലിങ്ക്: ${teacherUrl}`,
    ];

    if (credentials.autoCreateClassTeacher && credentials.teacherUsername) {
      lines.push(`യൂസർനെയിം: ${credentials.teacherUsername}`);
      if (credentials.teacherPassword) {
        lines.push(`പാസ്‌വേഡ്: ${credentials.teacherPassword}`);
      }
    }

    lines.push(
      "",
      `👨‍👩‍👧 *രക്ഷിതാക്കളുടെ (Parent) പോർട്ടൽ:*`,
      `ലിങ്ക്: ${parentUrl}`,
      "",
      `_എളുപ്പത്തിൽ ഉപയോഗിക്കുന്നതിനായി ഈ ലിങ്കുകൾ സേവ് ചെയ്യുകയോ ഫോണിന്റെ ഹോം സ്ക്രീനിലേക്ക് (Add to Home Screen) ചേർക്കുകയോ ചെയ്യുക._`,
    );

    return lines.join("\n");
  }

  const lines: string[] = [
    `*Smart Madrasa — ${credentials.madrasaName}*`,
    `Login Details & Portal Links:`,
    "",
    `🏫 *Sadr Usthad (Admin) Portal:*`,
    `Link: ${adminUrl}`,
    `Username: ${credentials.sadrUsername}`,
    `Password: ${credentials.sadrPassword}`,
    "",
    `🏛️ *Committee Portal:*`,
    `Link: ${committeeUrl}`,
    `Username: ${credentials.committeeUsername}`,
    `Password: ${credentials.committeePassword || "—"}`,
    "",
    `👩‍🏫 *Teacher Portal:*`,
    `Link: ${teacherUrl}`,
  ];

  if (credentials.autoCreateClassTeacher && credentials.teacherUsername) {
    lines.push(`Username: ${credentials.teacherUsername}`);
    if (credentials.teacherPassword) {
      lines.push(`Password: ${credentials.teacherPassword}`);
    }
  }

  lines.push(
    "",
    `👨‍👩‍👧 *Parent Portal:*`,
    `Link: ${parentUrl}`,
    "",
    `_Save these links or add them to your phone's Home Screen for quick access._`,
  );

  return lines.join("\n");
}

export interface MadrasaCreatedCredentialsModalProps {
  open: boolean;
  onClose: () => void;
  credentials: CreatedMadrasaCredentials | null;
  initiallyCopied?: boolean;
}

export function MadrasaCreatedCredentialsModal({
  open,
  onClose,
  credentials,
  initiallyCopied = false,
}: MadrasaCreatedCredentialsModalProps) {
  const [lang, setLang] = useState<CredentialsLanguage>("en");
  const [copied, setCopied] = useState(initiallyCopied);

  useEffect(() => {
    setCopied(initiallyCopied);
    setLang("en");
  }, [credentials, initiallyCopied]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  const messageText = useMemo(() => {
    if (!credentials) return "";
    return buildMadrasaCredentialsText(credentials, lang);
  }, [credentials, lang]);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(messageText);
    if (ok) {
      setCopied(true);
      toast.success(
        lang === "ml"
          ? "വിവരങ്ങൾ ക്ലിപ്പ്ബോർഡിലേക്ക് പകർത്തി!"
          : "Details copied to clipboard!",
      );
      setTimeout(() => setCopied(false), 2500);
    } else {
      toast.error("Failed to copy details");
    }
  };

  const handleShareWhatsApp = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(messageText)}`,
      "_blank",
    );
  };

  const handleLanguageChange = (nextLang: CredentialsLanguage) => {
    setLang(nextLang);
    setCopied(false);
  };

  return (
    <AnimatePresence>
      {open && credentials && (
        <motion.div
          key="madrasa-created-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
        >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-gray-100 bg-gray-50/50 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-primary-100 text-primary-700 flex items-center justify-center shadow-xs">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-base">
                  Madrasa Created Successfully
                </h3>
                <p className="text-xs text-gray-500 font-medium">
                  {credentials.madrasaName}{" "}
                  <span className="font-mono text-gray-400">
                    ({credentials.slug})
                  </span>
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Language Switcher Tabs */}
          <div className="px-5 pt-4 pb-2 flex items-center justify-between gap-3 shrink-0">
            <div className="inline-flex items-center gap-1 p-1 bg-gray-100 rounded-xl">
              <button
                type="button"
                onClick={() => handleLanguageChange("en")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer",
                  lang === "en"
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-500 hover:text-gray-700",
                )}
              >
                <Languages className="w-3.5 h-3.5" />
                English
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange("ml")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer",
                  lang === "ml"
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-500 hover:text-gray-700",
                )}
              >
                <Languages className="w-3.5 h-3.5" />
                മലയാളം
              </button>
            </div>

            {copied && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 bg-primary-50 border border-primary-200 px-2.5 py-1 rounded-full">
                <Check className="w-3.5 h-3.5" />
                Copied to clipboard
              </span>
            )}
          </div>

          {/* Body - Formatted Details Text */}
          <div className="px-5 py-3 overflow-y-auto flex-1">
            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4">
              <pre className="whitespace-pre-wrap break-words font-sans text-xs sm:text-sm text-gray-800 leading-relaxed select-all">
                {messageText}
              </pre>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-gray-100 bg-gray-50/50 flex flex-wrap gap-2.5 items-center justify-between shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 rounded-xl transition-colors shadow-xs cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-primary-600" />
                    <span className="text-primary-600">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-gray-500" />
                    <span>Copy All</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-primary-600 hover:bg-primary-700 text-white rounded-xl transition-all shadow-xs cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Share via WhatsApp
              </button>
            </div>
          </div>
        </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
