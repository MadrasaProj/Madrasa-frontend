import { useState, useEffect } from "react";
import {
  Zap,
  Play,
  RotateCw,
  Plus,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Layers,
  FileText,
  AlertTriangle,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { CrmAiSubNav } from "@/components/crm-ai/CrmAiSubNav";
import { WhatsAppBulkCampaignModal } from "@/components/crm-ai/WhatsAppBulkCampaignModal";
import { WhatsAppPresetsModal } from "@/components/crm-ai/WhatsAppPresetsModal";
import {
  WhatsAppSequenceItem,
  getWhatsAppSequences,
} from "@/lib/crm-whatsapp-api";
import { listDistricts, DistrictItem } from "@/lib/crm-api";
import { useAuthStore } from "@/store/auth";

export default function CrmAiCampaignsPage() {
  const token = useAuthStore((s) => s.accessToken);
  const role = useAuthStore((s) => s.user?.actorType);
  const canManageSequences = ["SUPER_ADMIN", "SALES_MANAGER"].includes(role || "");

  const [sequences, setSequences] = useState<WhatsAppSequenceItem[]>([]);
  const [districts, setDistricts] = useState<DistrictItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showPresetsModal, setShowPresetsModal] = useState(false);

  useEffect(() => {
    if (!token) return;
    loadData();
  }, [token]);

  const loadData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [seqs, dists] = await Promise.all([
        getWhatsAppSequences(token),
        listDistricts(token),
      ]);
      setSequences(seqs || []);
      setDistricts(dists || []);
    } catch (e) {
      // Silently handle
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-gray-50/60 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
          {/* Navigation */}
          <CrmAiSubNav />

          {/* Page Header */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/80 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-teal-100 text-teal-800 rounded-2xl">
                <Zap className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  Bulk Automations & Smart Sequences
                </h1>
                <p className="text-xs text-gray-500 mt-0.5">
                  Carefully paced campaigns and automated follow-up sequences
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setShowPresetsModal(true)}
                className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
              >
                <FileText className="w-4 h-4 text-gray-600" />
                <span>Templates & Sequences</span>
              </button>

              <button
                type="button"
                onClick={() => setShowBulkModal(true)}
                className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-xl text-xs font-black transition-all shadow-md flex items-center gap-2 active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Launch New Campaign</span>
              </button>
            </div>
          </div>

          {/* Anti-Spam Architecture Card */}
          <div className="bg-gradient-to-br from-emerald-900 via-teal-900 to-gray-900 text-white rounded-3xl p-6 shadow-md border border-emerald-800/60 space-y-4">
            <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Multi-Layer Anti-Spam Protections</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <div className="bg-white/10 p-4 rounded-2xl border border-white/10 space-y-1.5">
                <h4 className="font-bold text-sm text-emerald-200">24-Hour Lead Protection</h4>
                <p className="text-xs text-emerald-100/80 leading-relaxed">
                  Recent CRM activity and outbound-only contacts stay excluded; recent WhatsApp replies remain eligible. Cold outreach is capped at 25 unique people per rolling 24 hours.
                </p>
              </div>
              <div className="bg-white/10 p-4 rounded-2xl border border-white/10 space-y-1.5">
                <h4 className="font-bold text-sm text-emerald-200">Multi-Variant Shuffling</h4>
                <p className="text-xs text-emerald-100/80 leading-relaxed">
                  Choose saved preset bundles. Each selected bundle goes to every eligible lead; variants inside each bundle are selected per message.
                </p>
              </div>
              <div className="bg-white/10 p-4 rounded-2xl border border-white/10 space-y-1.5">
                <h4 className="font-bold text-sm text-emerald-200">Paced Delivery</h4>
                <p className="text-xs text-emerald-100/80 leading-relaxed">
                  Sends are spread across the configured interval to avoid bursts. Pacing does not guarantee delivery or replace WhatsApp policy compliance.
                </p>
              </div>
            </div>
          </div>

          {/* Active Cadences & Sequences */}
          <div className="bg-white rounded-3xl border border-gray-200/80 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-xs sm:text-sm text-gray-800 uppercase tracking-wider">
                  Automated Multi-Step Sequences ({sequences.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={loadData}
                className="text-xs text-emerald-700 hover:text-emerald-900 font-semibold flex items-center gap-1"
              >
                <RotateCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
            </div>

            {loading ? (
              <div className="py-16 text-center text-gray-400">
                <RotateCw className="w-6 h-6 animate-spin mx-auto text-emerald-600" />
                <p className="text-xs mt-2 font-medium">Loading sequences...</p>
              </div>
            ) : sequences.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-14 h-14 bg-gray-100 text-gray-400 rounded-2xl mx-auto flex items-center justify-center">
                  <Layers className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-800 text-sm">No Sequences Configured Yet</h4>
                  <p className="text-xs text-gray-400 max-w-sm mx-auto mt-0.5">
                    Build multi-step automated message cadences with pre-scheduled follow-up intervals.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPresetsModal(true)}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors shadow-2xs"
                >
                  {canManageSequences ? "Create First Sequence" : "View Sequences"}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {sequences.map((seq) => (
                  <div
                    key={seq.id}
                    className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-gray-50/80 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-gray-900">{seq.title}</h4>
                        <span
                          className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                            seq.isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {seq.isActive ? "Active" : "Paused"}
                        </span>
                      </div>
                      {seq.description && (
                        <p className="text-xs text-gray-500">{seq.description}</p>
                      )}
                      <div className="flex items-center gap-3 text-xs text-gray-400 pt-0.5">
                        <span>{seq.steps.length} Steps</span>
                        <span>•</span>
                        <span>{seq._count?.enrollments || 0} Leads Enrolled</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowPresetsModal(true)}
                      className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-colors"
                    >
                      View Steps
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bulk Automation Modal */}
        <WhatsAppBulkCampaignModal
          isOpen={showBulkModal}
          onClose={() => setShowBulkModal(false)}
          districts={districts.map((d) => d.name)}
          onCampaignLaunched={loadData}
        />

        {/* Presets Modal */}
        <WhatsAppPresetsModal
          isOpen={showPresetsModal}
          onClose={() => setShowPresetsModal(false)}
          initialTab="sequences"
        />
      </div>
    </DashboardLayout>
  );
}
