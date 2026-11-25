import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, LogOut, ShieldAlert } from "lucide-react";
import { useEffect } from "react";

interface LeaveDrawModalProps {
  open: boolean;
  isDrawInProgress: boolean;
  isLoggingOut: boolean;
  targetLabel?: string;
  onStay: () => void;
  onLeave: () => void;
}

export function LeaveDrawModal({
  open,
  isDrawInProgress,
  isLoggingOut,
  targetLabel,
  onStay,
  onLeave,
}: LeaveDrawModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onStay();
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [open, onStay]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="leave-draw-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onStay}
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-draw-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#141726]/80 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            key="leave-draw-panel"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md border border-[#af9c71] bg-[var(--wl-surface)] text-[var(--wl-text)] [box-shadow:var(--wl-shadow-soft)]"
          >
            {/* Header */}
            <div className="flex items-start gap-3 border-b border-[var(--wl-border)] px-6 py-4">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center border border-[#af9c71]/60 bg-[#af9c71]/15 text-[var(--wl-accent-light)]">
                {isDrawInProgress ? (
                  <AlertTriangle className="h-4 w-4 text-rose-400 [html[data-theme='light']_&]:text-rose-600" />
                ) : (
                  <ShieldAlert className="h-4 w-4" />
                )}
              </div>
              <div>
                <h2
                  id="leave-draw-title"
                  className="font-thai text-lg font-semibold leading-snug text-[var(--wl-text)]"
                >
                  {isLoggingOut
                    ? "ต้องการออกจากหน้าจับรางวัลและล็อกระบบหรือไม่?"
                    : "ต้องการออกจากหน้าจับรางวัลหรือไม่?"}
                </h2>
                {targetLabel && !isLoggingOut && (
                  <p className="mt-0.5 text-xs text-[var(--wl-text-muted)]">
                    กำลังจะเปลี่ยนไปยัง: {targetLabel}
                  </p>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="space-y-3 px-6 py-5 text-sm leading-relaxed text-[var(--wl-text-muted)]">
              {isDrawInProgress && (
                <div className="border border-rose-400/60 bg-rose-500/12 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-200 [html[data-theme='light']_&]:border-rose-500/45 [html[data-theme='light']_&]:bg-rose-50 [html[data-theme='light']_&]:text-rose-800">
                  กำลังอยู่ระหว่างรอบจับรางวัลหรือรอยืนยันผู้โชคดี
                  หากออกจากหน้านี้ผลของรอบปัจจุบันจะยังไม่ถูกบันทึก
                </div>
              )}

              <p>
                {isLoggingOut
                  ? "คุณกำลังอยู่บนหน้าเวทีจับรางวัล หากยืนยันออก ระบบจะล็อกกลับสู่โหมดพนักงานและต้องกรอก PIN ใหม่เมื่อเข้าใช้งานอีกครั้ง"
                  : "คุณกำลังอยู่บนหน้าเวทีจับรางวัล หากออกไปหน้าอื่นลูกบอลในตู้จะรีเซ็ตการแสดงผลใหม่เมื่อกลับมา (ผลรางวัลที่ยืนยันแล้วจะยังคงบันทึกไว้ในเครื่อง)"}
              </p>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--wl-border)] bg-[var(--wl-bg)]/40 px-6 py-4">
              <button
                type="button"
                onClick={onLeave}
                className="inline-flex cursor-pointer items-center gap-1.5 border border-rose-400/70 bg-rose-600/15 px-4 py-2 font-thai text-sm font-medium text-rose-200 transition-colors hover:bg-rose-600 hover:text-white [html[data-theme='light']_&]:border-rose-600/60 [html[data-theme='light']_&]:bg-rose-50 [html[data-theme='light']_&]:text-rose-700 [html[data-theme='light']_&]:hover:bg-rose-600 [html[data-theme='light']_&]:hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{isLoggingOut ? "ออกและล็อกระบบ" : "ออกจากหน้านี้"}</span>
              </button>

              <button
                type="button"
                onClick={onStay}
                autoFocus
                className="btn-atelier-primary inline-flex cursor-pointer items-center gap-2 px-5 py-2 font-thai text-sm font-semibold"
              >
                <span>อยู่หน้าจับรางวัลต่อ</span>
                <kbd className="bg-black/15 px-1.5 py-0.5 text-[11px] font-medium">
                  Esc
                </kbd>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
