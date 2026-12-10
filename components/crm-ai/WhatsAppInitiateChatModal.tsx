import { useState, useEffect } from "react";
import {
  Search,
  MessageSquare,
  Building2,
  Phone,
  MapPin,
  X,
  RefreshCw,
  Plus,
  UserCheck,
} from "lucide-react";
import { listLeads, LeadListItem } from "@/lib/crm-api";
import { useAuthStore } from "@/store/auth";

interface WhatsAppInitiateChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLead: (lead: LeadListItem) => void;
}

export function WhatsAppInitiateChatModal({
  isOpen,
  onClose,
  onSelectLead,
}: WhatsAppInitiateChatModalProps) {
  const token = useAuthStore((s) => s.accessToken);
  const [leads, setLeads] = useState<LeadListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !token) return;
    loadLeads();
  }, [isOpen, token, search]);

  const loadLeads = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await listLeads(token, {
        search: search.trim() || undefined,
      });
      setLeads(res || []);
      setLoadError(null);
    } catch {
      setLeads([]);
      setLoadError("Could not load CRM leads. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-gray-100 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-emerald-600 text-white">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/15 rounded-xl">
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">Start a New WhatsApp Chat</h3>
              <p className="text-xs text-emerald-100">Select any existing CRM lead to initiate or continue chat</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-gray-100 bg-gray-50/50">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by madrasa name, place, district or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-xs pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-emerald-500 transition-all focus:outline-none font-medium"
              autoFocus
            />
          </div>
        </div>

        {/* Lead Results */}
        <div className="p-4 overflow-y-auto space-y-2 flex-1">
          {loading ? (
            <div className="py-16 text-center text-gray-400 space-y-2">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-emerald-600" />
              <p className="text-xs">Searching CRM leads...</p>
            </div>
          ) : loadError ? (
            <div role="alert" className="py-12 text-center text-sm text-rose-700">
              <p>{loadError}</p>
              <button onClick={loadLeads} className="mt-3 font-semibold underline">Try again</button>
            </div>
          ) : leads.length === 0 ? (
            <div className="py-16 text-center text-gray-400 space-y-2">
              <Building2 className="w-8 h-8 mx-auto text-gray-300" />
              <p className="text-xs">No matching CRM leads found with that query.</p>
            </div>
          ) : (
            leads.map((lead) => {
              const primaryContact = lead.contacts?.find((c) => c.isPrimary) || lead.contacts?.[0];
              const phone = primaryContact?.whatsapp || primaryContact?.phone || primaryContact?.secondaryPhone;

              return (
                <div
                  key={lead.id}
                  onClick={() => {
                    onSelectLead(lead);
                    onClose();
                  }}
                  className="p-3.5 bg-white border border-gray-200/90 hover:border-emerald-500 hover:bg-emerald-50/40 rounded-2xl transition-all cursor-pointer flex items-center justify-between gap-3 shadow-2xs group"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-xs sm:text-sm text-gray-900 group-hover:text-emerald-700 transition-colors truncate">
                        {lead.madrasaName || lead.name}
                      </h4>
                      <p className="text-[10px] text-gray-500 truncate font-mono">{lead.madrasaName ? `Code ${lead.name} · ID ${lead.uniqueId || "missing"}` : `ID ${lead.uniqueId || "missing"}`}</p>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                        {lead.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-gray-500 flex-wrap">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-gray-400" />
                        <span>{lead.district} {lead.place ? `• ${lead.place}` : ""}</span>
                      </span>

                      {phone && (
                        <span className="flex items-center gap-1 font-semibold text-emerald-700">
                          <Phone className="w-3 h-3 text-emerald-600" />
                          <span>{primaryContact?.name ? `${primaryContact.name}: ` : ""}{phone}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <button className="px-3 py-1.5 bg-emerald-600 group-hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shrink-0 flex items-center gap-1 shadow-2xs">
                    <span>Chat</span>
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 bg-gray-50 border-t border-gray-100 flex justify-between items-center text-xs text-gray-500">
          <span>Clicking a lead opens their WhatsApp history or starts a new conversation</span>
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl font-semibold text-gray-600 hover:bg-gray-200 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
