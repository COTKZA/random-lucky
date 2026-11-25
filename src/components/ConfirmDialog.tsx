import { AlertTriangleIcon, CloseIcon } from "@/components/icons/Icons";
import type { ConfirmDialogOptions } from "@/types/luckyDraw";

interface ConfirmDialogProps {
  dialog: ConfirmDialogOptions | null;
  onClose: () => void;
}

export function ConfirmDialog({ dialog, onClose }: ConfirmDialogProps) {
  if (!dialog) {
    return null;
  }

  const isDanger = dialog.tone !== "gold";

  const handleConfirm = () => {
    dialog.onConfirm();
    onClose();
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[60] flex items-center justify-center bg-[#191C2C]/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onClose}
    >
      <div
        className="animate-winner-pop relative w-full max-w-md rounded-2xl border border-[#B39F71]/40 bg-[#24283D]/95 p-6 text-[#F1F1F3] shadow-[0_24px_70px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-[#E0E0E3]/70 transition hover:bg-white/10 hover:text-white"
          aria-label="ปิดหน้าต่างยืนยัน"
        >
          <CloseIcon className="h-5 w-5" />
        </button>

        <div className="flex items-start gap-4">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
              isDanger
                ? "border-rose-400/40 bg-rose-500/15 text-rose-300"
                : "border-[#B39F71]/40 bg-[#B39F71]/15 text-[#D4C39A]"
            }`}
          >
            <AlertTriangleIcon className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1 pr-6">
            <h3
              id="confirm-dialog-title"
              className="text-lg font-semibold text-white"
            >
              {dialog.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#E0E0E3]/85">
              {dialog.message}
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#E0E0E3] transition hover:bg-white/10"
          >
            {dialog.cancelLabel ?? "ยกเลิก"}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
              isDanger
                ? "bg-rose-600 text-white shadow-lg shadow-rose-950/50 hover:bg-rose-500"
                : "bg-gradient-to-r from-[#B39F71] to-[#D4C39A] text-[#191C2C] shadow-lg shadow-black/40 hover:brightness-105"
            }`}
          >
            {dialog.confirmLabel ?? "ยืนยัน"}
          </button>
        </div>
      </div>
    </div>
  );
}
