import { ArrowLeft, Eye, EyeOff, Lock } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useAdminAuth } from "@/context/adminAuthStore";
import { getCooldownRemainingMs } from "@/lib/adminAuth";

interface LocationState {
  from?: string;
}

export function AdminLoginPage() {
  const { isAdmin, loginWithPin } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const state = (location.state as LocationState | null) ?? null;
  const targetPath =
    state?.from && state.from !== "/admin" ? state.from : "/draw";

  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(() =>
    Math.ceil(getCooldownRemainingMs() / 1000),
  );

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      const rem = Math.ceil(getCooldownRemainingMs() / 1000);
      setCooldownSec(rem);
      if (rem <= 0) {
        setError(null);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  if (isAdmin) {
    return <Navigate to={targetPath} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || cooldownSec > 0) return;

    setSubmitting(true);
    setError(null);
    try {
      const result = await loginWithPin(pin);
      if (result.ok) {
        void navigate(targetPath, { replace: true });
      } else {
        setError(result.error ?? "รหัสผ่านไม่ถูกต้อง");
        if (result.cooldownMs && result.cooldownMs > 0) {
          setCooldownSec(Math.ceil(result.cooldownMs / 1000));
        }
        setPin("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-5 py-12">
      <div className="border border-[var(--wl-border-strong)] bg-[var(--wl-surface)] p-7 [box-shadow:var(--wl-shadow-card)] sm:p-9">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--wl-border)] pb-5">
          <div>
            <h1 className="font-thai text-2xl font-semibold tracking-tight text-[var(--wl-text)]">
              เข้าสู่ระบบผู้จัดงาน
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--wl-text-muted)]">
              กรอกรหัสผ่าน Admin PIN เพื่อปลดล็อกเวทีจับรางวัล ตั้งค่า และสรุปผล
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[var(--wl-border-strong)] bg-[var(--wl-bg)]/50 text-[var(--wl-accent)]">
            <Lock className="h-4 w-4" />
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="admin-pin-input"
              className="mb-2 block text-xs font-medium text-[var(--wl-text-muted)]"
            >
              รหัสผ่าน Admin PIN
            </label>
            <div className="relative">
              <input
                id="admin-pin-input"
                type={showPin ? "text" : "password"}
                inputMode="numeric"
                autoComplete="current-password"
                autoFocus
                disabled={submitting || cooldownSec > 0}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (error && cooldownSec <= 0) setError(null);
                }}
                placeholder="••••••"
                className={`min-h-[48px] w-full border bg-[var(--wl-bg)]/55 py-3 pr-12 pl-4 font-mono text-base tracking-[0.28em] text-[var(--wl-text)] outline-none transition-colors disabled:opacity-50 ${
                  error
                    ? "border-rose-400 focus:border-rose-400"
                    : "border-[var(--wl-border-strong)] focus:border-[var(--wl-accent)]"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                aria-label={showPin ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
              >
                {showPin ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="border border-rose-400/50 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-200 [html[data-theme='light']_&]:text-rose-800"
            >
              {cooldownSec > 0
                ? `ลองรหัสผิดหลายครั้ง กรุณารอ ${cooldownSec} วินาที`
                : error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || cooldownSec > 0 || !pin.trim()}
            className="btn-atelier-primary min-h-[46px] w-full cursor-pointer py-3 font-thai text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cooldownSec > 0
              ? `รอปลดล็อก (${cooldownSec}s)`
              : submitting
                ? "กำลังตรวจสอบ..."
                : "ปลดล็อกเข้าสู่โหมดผู้จัดงาน"}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--wl-border)] pt-4 text-xs">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[var(--wl-text-muted)] transition-colors hover:text-[var(--wl-text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>กลับหน้าหลัก</span>
          </Link>
          <Link
            to="/participants"
            className="text-[var(--wl-text-muted)] transition-colors hover:text-[var(--wl-text)]"
          >
            ตรวจรายชื่อพนักงาน
          </Link>
        </div>
      </div>
    </div>
  );
}
