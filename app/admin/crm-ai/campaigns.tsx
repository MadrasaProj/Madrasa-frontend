import { useState, useEffect, useCallback } from "react";
import {
  Zap,
  ShieldCheck,
  MessageSquare,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { CrmAiSubNav } from "@/components/crm-ai/CrmAiSubNav";
import { WhatsAppPresetsWorkspace } from "@/components/crm-ai/WhatsAppPresetsWorkspace";
import { LeadRangeWhatsAppModal } from "@/components/crm/LeadRangeWhatsAppModal";
import {
  listDistricts,
  listInternalUsers,
  type DistrictItem,
  type InternalUserItem,
} from "@/lib/crm-api";
import { useAuthStore } from "@/store/auth";

export default function CrmAiCampaignsPage() {
  const token = useAuthStore((s) => s.accessToken);

  const [districts, setDistricts] = useState<DistrictItem[]>([]);
  const [assigneeOptions, setAssigneeOptions] = useState<InternalUserItem[]>([]);
  const [showRangeWaModal, setShowRangeWaModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);

  const toast = useCallback((text: string, isError = false) => {
    setToastMessage({ text, isError });
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  useEffect(() => {
    if (!token) return;
    void Promise.all([
      listDistricts(token).catch(() => []),
      listInternalUsers(token).catch(() => []),
    ]).then(([dists, users]) => {
      setDistricts(dists || []);
      setAssigneeOptions(users || []);
    });
  }, [token]);

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-5 pb-12">
        {toastMessage && (
          <div
            className={`fixed top-4 right-4 z-50 px-4 py-2.5 rounded-2xl shadow-xl text-xs sm:text-sm font-bold flex items-center gap-2 border ${
              toastMessage.isError
                ? "bg-rose-50 border-rose-300 text-rose-900"
                : "bg-primary-50 border-primary-300 text-primary-950"
            }`}
          >
            {toastMessage.isError ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-primary-700 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        )}

        {/* Navigation */}
        <CrmAiSubNav className="mb-0 sm:mb-0" />

        {/* Page Header */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-gray-200/80 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-primary-100 text-primary-800 rounded-2xl">
                <Zap className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  Automations, Templates &amp; Sequences
                </h1>
                <p className="text-xs text-gray-500 mt-0.5">
                  Manage drip sequences, reusable templates, auto-reply rules, and WA Range outreach
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setShowRangeWaModal(true)}
                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-2 active:scale-95"
              >
                <MessageSquare className="w-4 h-4" />
                <span>WA Range</span>
              </button>
            </div>
          </div>

          {/* Collapsible Anti-Spam Guidelines */}
          <details className="group bg-primary-50/70 border border-primary-200/80 rounded-2xl shadow-2xs">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-xs font-bold text-primary-900">
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary-700 shrink-0" />
                <span>Multi-Layer Anti-Spam &amp; Paced Delivery Protections</span>
              </span>
              <ChevronDown className="w-4 h-4 text-primary-700 transition-transform group-open:rotate-180" />
            </summary>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 px-4 pb-4 pt-1 border-t border-primary-200/50">
              <div className="bg-white/90 p-3.5 rounded-xl border border-primary-100 space-y-1">
                <h4 className="font-bold text-xs text-primary-950">24-Hour Lead Protection</h4>
                <p className="text-[11px] text-gray-600 leading-relaxed">
                  Recent CRM activity and outbound-only contacts stay excluded; recent WhatsApp replies remain eligible. Cold outreach is capped at 25 unique people per rolling 24 hours.
                </p>
              </div>
              <div className="bg-white/90 p-3.5 rounded-xl border border-primary-100 space-y-1">
                <h4 className="font-bold text-xs text-primary-950">Multi-Variant Shuffling</h4>
                <p className="text-[11px] text-gray-600 leading-relaxed">
                  Choose saved preset bundles. Each selected bundle goes to every eligible lead; variants inside each bundle are selected per message.
                </p>
              </div>
              <div className="bg-white/90 p-3.5 rounded-xl border border-primary-100 space-y-1">
                <h4 className="font-bold text-xs text-primary-950">Paced Delivery</h4>
                <p className="text-[11px] text-gray-600 leading-relaxed">
                  Sends are spread across the configured interval to avoid bursts while keeping WhatsApp policy compliance top of mind.
                </p>
              </div>
            </div>
          </details>

          {/* Inline Full-Page Workspace: Drip Sequences | Message Templates | Auto-Replies */}
          <WhatsAppPresetsWorkspace mode="page" initialTab="sequences" />

        {/* WA Range Action Modal (consistent with Leads tab) */}
        <LeadRangeWhatsAppModal
          isOpen={showRangeWaModal}
          onClose={() => setShowRangeWaModal(false)}
          token={token}
          assigneeOptions={assigneeOptions}
          districts={districts}
          onSuccess={(message) => toast(message)}
          onError={(message) => toast(message, true)}
        />
      </div>
    </DashboardLayout>
  );
}
