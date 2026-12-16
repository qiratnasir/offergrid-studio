import { CheckCircle2, Info } from "lucide-react";

export interface ToastState {
  id: number;
  message: string;
  tone: "success" | "info";
}

export function Toast({ toast }: { toast: ToastState | null }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4" role="status" aria-live="polite">
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-2 rounded-lg border border-line bg-ink px-4 py-2.5 text-sm font-medium text-canvas shadow-lg"
        >
          {toast.tone === "success" ? <CheckCircle2 size={16} aria-hidden /> : <Info size={16} aria-hidden />}
          {toast.message}
        </div>
      )}
    </div>
  );
}
