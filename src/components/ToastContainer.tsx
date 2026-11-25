import {
  AlertTriangleIcon,
  CheckIcon,
  CloseIcon,
  SparklesIcon,
} from "@/components/icons/Icons";
import type { ToastItem } from "@/types/luckyDraw";

interface ToastContainerProps {
  toasts: readonly ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed right-5 bottom-24 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:bottom-6"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.type === "success"
            ? "border-emerald-400/40 bg-[#24283D]/95 text-emerald-100"
            : toast.type === "warning"
              ? "border-amber-400/45 bg-[#24283D]/95 text-amber-100"
              : toast.type === "error"
                ? "border-rose-400/45 bg-[#24283D]/95 text-rose-100"
                : "border-[#B39F71]/45 bg-[#24283D]/95 text-[#EFE6CE]";

        return (
          <div
            key={toast.id}
            className={`animate-slide-in-right pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 shadow-[0_14px_35px_rgba(0,0,0,0.45)] backdrop-blur-[2px] ${toneClasses}`}
          >
            <span className="shrink-0">
              {toast.type === "success" ? (
                <CheckIcon className="h-4 w-4 text-emerald-400" />
              ) : toast.type === "warning" || toast.type === "error" ? (
                <AlertTriangleIcon className="h-4 w-4 text-amber-300" />
              ) : (
                <SparklesIcon className="h-4 w-4 text-[#D4C39A]" />
              )}
            </span>
            <p className="flex-1 text-sm font-medium">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-md p-1 text-white/60 transition hover:bg-white/10 hover:text-white"
              aria-label="ปิดการแจ้งเตือน"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
