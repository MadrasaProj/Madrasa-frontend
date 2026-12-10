import { useState, useEffect } from "react";
import {
  AlertCircle,
  Clock,
  Sparkles,
  MessageSquare,
  RotateCw,
  ChevronRight,
  ShieldAlert,
  User,
  Phone,
  CheckCircle2,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { CrmAiSubNav } from "@/components/crm-ai/CrmAiSubNav";
import { WhatsAppChatDrawer } from "@/components/crm-ai/WhatsAppChatDrawer";
import {
  UnansweredConversationItem,
  getUnansweredWhatsAppConversations,
} from "@/lib/crm-whatsapp-api";
import { useAuthStore } from "@/store/auth";

export default function CrmAiUnansweredPage() {
  const token = useAuthStore((s) => s.accessToken);

  const [unanswered, setUnanswered] = useState<UnansweredConversationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedLead, setSelectedLead] = useState<UnansweredConversationItem | null>(null);

  useEffect(() => {
    if (!token) return;
    loadData();
  }, [token]);

  const loadData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await getUnansweredWhatsAppConversations(token);
      setUnanswered(res || []);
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
              <div className="p-3 bg-amber-100 text-amber-800 rounded-2xl">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  Inbound Inquiry Desk (Unanswered &gt; 24h)
                </h1>
                <p className="text-xs text-gray-500 mt-0.5">
                  AI-assisted response queue for incoming messages awaiting follow-up
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={loadData}
              className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <RotateCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh Desk</span>
            </button>
          </div>

          {/* Attention Queue */}
          <div className="bg-white rounded-3xl border border-gray-200/80 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <h3 className="font-bold text-xs sm:text-sm text-gray-800 uppercase tracking-wider">
                Pending Responses ({unanswered.length})
              </h3>
            </div>

            {loading ? (
              <div className="py-20 text-center text-gray-400">
                <RotateCw className="w-8 h-8 animate-spin mx-auto text-amber-600" />
                <p className="text-xs font-semibold mt-2">Checking unanswered inquiries...</p>
              </div>
            ) : unanswered.length === 0 ? (
              <div className="py-20 text-center space-y-3">
                <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-3xl mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-800 text-sm">All Clear! Zero Backlog</h4>
                  <p className="text-xs text-gray-400 max-w-sm mx-auto mt-0.5">
                    Every incoming WhatsApp message received in the last 24+ hours has been answered.
                  </p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {unanswered.map((item) => {
                  const assignedAgent = item.contributors?.[0]?.user?.name || "Unassigned";
                  const primaryContact = item.contacts?.[0];

                  return (
                    <div
                      key={item.leadId}
                      onClick={() => setSelectedLead(item)}
                      className="p-4 sm:p-5 hover:bg-amber-50/40 cursor-pointer transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-sm text-gray-900">{item.madrasaName || item.leadName}</h4>
                          <p className="text-[10px] text-gray-500 font-mono">{item.madrasaName ? `Code ${item.leadName} · ` : ""}ID {item.uniqueId || "missing"}</p>
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-gray-100 text-gray-700">
                            {item.leadStatus}
                          </span>
                          <span
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                              item.urgency === "HIGH"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {Math.floor(item.elapsedHours)} Hours Unanswered
                          </span>
                        </div>

                        <p className="text-xs text-gray-700 italic bg-amber-50/80 p-2.5 rounded-xl border border-amber-200/70 max-w-2xl">
                          "{item.lastInboundMessage}"
                        </p>

                        <div className="flex items-center gap-3 text-xs text-gray-500 pt-0.5">
                          {primaryContact?.name && (
                            <span>{primaryContact.name} ({primaryContact.phone})</span>
                          )}
                          {item.district && <span>• {item.district}</span>}
                          <span>• Rep: {assignedAgent}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedLead(item);
                          }}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all active:scale-95"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
                          <span>AI Reply Drawer</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Live Drawer */}
        {selectedLead && (
          <WhatsAppChatDrawer
            isOpen={!!selectedLead}
            onClose={() => setSelectedLead(null)}
            leadId={selectedLead.leadId}
            leadName={selectedLead.leadName}
            district={selectedLead.district}
            contacts={selectedLead.contacts as any}
            onStatusUpdated={loadData}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
