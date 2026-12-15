import { FileText, X } from "lucide-react";
import {
  WhatsAppPresetsWorkspace,
  type PresetsWorkspaceTab,
} from "./WhatsAppPresetsWorkspace";

interface WhatsAppPresetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  leadIdForPreview?: string;
  initialTab?: PresetsWorkspaceTab;
}

export function WhatsAppPresetsModal({
  isOpen,
  onClose,
  leadIdForPreview,
  initialTab = "templates",
}: WhatsAppPresetsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-gray-100 overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 rounded-xl">
              <FileText className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">
                Templates, Sequences &amp; Auto-Replies
              </h3>
              <p className="text-xs text-gray-300">
                Reusable WhatsApp presets and automated follow-up rules
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <WhatsAppPresetsWorkspace
          mode="modal"
          isActive={isOpen}
          leadIdForPreview={leadIdForPreview}
          initialTab={initialTab}
        />

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
