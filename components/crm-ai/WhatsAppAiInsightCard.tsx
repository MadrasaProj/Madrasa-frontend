import { ArrowRight, Sparkles, X } from "lucide-react";
import type { AiInsightItem } from "@/lib/crm-whatsapp-api";

interface WhatsAppAiInsightCardProps {
  insight: AiInsightItem;
  sourceText: string;
  onDismiss: () => void;
  onUseReply: (reply: string) => void;
  onApproveReply: (insightId: string, reply: string) => void;
  onApplyStatus: (insightId: string) => void;
}

export function WhatsAppAiInsightCard({
  insight,
  sourceText,
  onDismiss,
  onUseReply,
  onApproveReply,
  onApplyStatus,
}: WhatsAppAiInsightCardProps) {
  if (insight.reviewStatus !== "PENDING_REVIEW") return null;
  const context = sourceText.trim().slice(0, 180);

  return (
    <section className="mt-2 max-w-[92%] rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs space-y-2" aria-label="AI suggestion for this message">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold text-sky-950">
          <Sparkles className="h-3.5 w-3.5 text-sky-600" />
          <span>Suggestion for this message</span>
          {insight.intent && <span className="rounded-full bg-sky-200 px-2 py-0.5 text-[10px] uppercase">{insight.intent}</span>}
        </div>
        <button type="button" onClick={onDismiss} aria-label="Dismiss AI suggestion" className="rounded p-1 text-gray-500 hover:bg-sky-100"><X className="h-3.5 w-3.5" /></button>
      </div>
      <p className="rounded-lg border border-sky-100 bg-white/80 p-2 text-gray-600">For: “{context || "WhatsApp message"}{sourceText.length > 180 ? "…" : ""}”</p>
      {insight.summary && <p className="text-gray-700">{insight.summary}</p>}
      {insight.suggestedTemplateId && insight.suggestedReply && (
        <div className="space-y-2 rounded-lg border border-sky-200 bg-white p-2.5">
          {insight.suggestedAction && <p className="font-semibold text-sky-800">{insight.suggestedAction}</p>}
          <p className="whitespace-pre-wrap text-gray-800">{insight.suggestedReply}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => onUseReply(insight.suggestedReply!)} className="rounded-lg bg-sky-50 px-2.5 py-1 font-semibold text-sky-800">Use in composer</button>
            <button type="button" onClick={() => onApproveReply(insight.id, insight.suggestedReply!)} className="rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white">Approve &amp; send</button>
          </div>
        </div>
      )}
      {insight.suggestedLeadStatus && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-white p-2.5">
          <span className="text-gray-700">Suggested stage: <strong>{insight.suggestedLeadStatus}</strong></span>
          <button type="button" onClick={() => onApplyStatus(insight.id)} className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 font-bold text-white"><ArrowRight className="h-3 w-3" />Apply stage</button>
        </div>
      )}
    </section>
  );
}
