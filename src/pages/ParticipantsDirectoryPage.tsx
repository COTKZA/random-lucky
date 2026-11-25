import { ArrowLeft, ArrowRight, Lock, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { THEME_CONFIG } from "@/config/theme";
import { useAdminAuth } from "@/context/adminAuthStore";
import { useLottery } from "@/context/LotteryContext";

const PAGE_SIZE = 50;

function formatDepartment(department: string): string {
  const clean = department.trim();
  if (!clean) return "—";
  return clean.startsWith("แผนก") ? clean : `แผนก ${clean}`;
}

function departmentMatchKey(department: string): string {
  return department
    .trim()
    .replace(/\s*&\s*/g, "&")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function ParticipantsDirectoryPage() {
  const { state } = useLottery();
  const { isAdmin } = useAdminAuth();

  const [query, setQuery] = useState("");
  const [deptKeyFilter, setDeptKeyFilter] = useState("all");
  const [page, setPage] = useState(1);

  // Deduplicate case/spacing variations (e.g. CEO Office vs CEO OFFICE) with live counts
  const departmentOptions = useMemo(() => {
    const groups = new Map<string, { key: string; label: string; count: number }>();
    for (const p of state.participants) {
      const clean = p.department.trim();
      if (!clean) continue;
      const key = departmentMatchKey(clean);
      const existing = groups.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        groups.set(key, { key, label: clean, count: 1 });
      }
    }
    return Array.from(groups.values()).sort((a, b) =>
      a.label.localeCompare(b.label, "th"),
    );
  }, [state.participants]);

  const activeDeptOption = useMemo(
    () => departmentOptions.find((d) => d.key === deptKeyFilter) ?? null,
    [departmentOptions, deptKeyFilter],
  );

  const filtered = useMemo(() => {
    const rawQ = query.trim().toLowerCase();
    const numericQ = rawQ.replace(/^#/, "");

    return state.participants.filter((p) => {
      if (
        deptKeyFilter !== "all" &&
        departmentMatchKey(p.department) !== deptKeyFilter
      ) {
        return false;
      }
      if (!rawQ) return true;

      return (
        p.name.toLowerCase().includes(rawQ) ||
        p.id.toLowerCase().includes(numericQ) ||
        p.ballLabel.toLowerCase() === numericQ ||
        p.ballLabel.toLowerCase().includes(numericQ) ||
        p.department.toLowerCase().includes(rawQ)
      );
    });
  }, [state.participants, deptKeyFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const hasActiveFilter = query.trim().length > 0 || deptKeyFilter !== "all";

  // Show highlighted Atelier Raffle Ticket when employee narrows search to 1-3 matches
  const highlightedMatches =
    query.trim().length > 0 && filtered.length > 0 && filtered.length <= 3
      ? filtered
      : [];

  const clearAllFilters = () => {
    setQuery("");
    setDeptKeyFilter("all");
    setPage(1);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col px-4 py-5 sm:px-6 sm:py-8">
      {/* Compact Header Strip with Quiet Back Link */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--wl-border)] pb-5">
        <div>
          <Link
            to="/"
            className="mb-2 inline-flex items-center gap-1.5 text-xs text-[var(--wl-text-muted)] transition-colors hover:text-[var(--wl-text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>กลับหน้าหลัก</span>
          </Link>
          <h1 className="font-thai text-2xl font-semibold tracking-tight text-[var(--wl-text)] sm:text-3xl">
            ตรวจสอบรายชื่อผู้มีสิทธิ์จับรางวัล
          </h1>
          <p className="mt-1 text-xs text-[var(--wl-text-muted)] sm:text-sm">
            {THEME_CONFIG.eventSubtitle} · ค้นหาชื่อหรือรหัสพนักงานเพื่อดูหมายเลขลูกบอลของคุณ
          </p>
        </div>

        <div className="tabular-nums border-l border-[var(--wl-border)] pl-4 text-right text-xs text-[var(--wl-text-muted)]">
          <div>ผู้มีสิทธิ์ทั้งหมด</div>
          <div className="font-thai text-2xl font-semibold leading-tight text-[var(--wl-text)]">
            {state.participants.length}
            <span className="ml-1 text-xs font-normal text-[var(--wl-text-muted)]">
              คน
            </span>
          </div>
        </div>
      </div>

      {/* Sticky Search & Department Filter Bar (16px input avoids iOS zoom) */}
      <div className="sticky top-0 z-10 -mx-4 border-b border-[var(--wl-border)] bg-[var(--wl-bg)]/96 px-4 py-3.5 sm:-mx-6 sm:px-6">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--wl-accent)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="พิมพ์ชื่อ-นามสกุล, รหัสพนักงาน (เช่น 6730011), เลขลูกบอล หรือแผนก..."
              aria-label="ค้นหารายชื่อพนักงาน"
              className="min-h-[46px] w-full border border-[var(--wl-border-strong)] bg-[var(--wl-surface)] py-2.5 pr-11 pl-10 text-base text-[var(--wl-text)] placeholder:text-[var(--wl-text-muted)]/75 outline-none transition-colors focus:border-[var(--wl-accent)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setPage(1);
                }}
                aria-label="ล้างคำค้นหา"
                className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="sm:col-span-4">
            <select
              value={deptKeyFilter}
              onChange={(e) => {
                setDeptKeyFilter(e.target.value);
                setPage(1);
              }}
              aria-label="กรองตามแผนก"
              className="min-h-[46px] w-full border border-[var(--wl-border)] bg-[var(--wl-surface)] px-3.5 py-2.5 text-sm text-[var(--wl-text)] outline-none transition-colors focus:border-[var(--wl-accent)] [&>option]:bg-[var(--wl-surface)]"
            >
              <option value="all">
                ทุกแผนก ({departmentOptions.length} แผนก)
              </option>
              {departmentOptions.map((dept) => (
                <option key={dept.key} value={dept.key}>
                  {formatDepartment(dept.label)} ({dept.count})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Filter Context Bar */}
        {hasActiveFilter && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--wl-text-muted)]">
            <span className="tabular-nums">
              พบ <strong className="font-semibold text-[var(--wl-text)]">{filtered.length}</strong>{" "}
              รายชื่อ
              {activeDeptOption && (
                <> ใน <strong className="font-medium text-[var(--wl-text)]">{formatDepartment(activeDeptOption.label)}</strong></>
              )}
              {query.trim() && (
                <> ที่ตรงกับ &ldquo;<span className="text-[var(--wl-text)]">{query.trim()}</span>&rdquo;</>
              )}
            </span>
            <button
              type="button"
              onClick={clearAllFilters}
              className="cursor-pointer border-b border-[var(--wl-border-strong)] text-[var(--wl-text)] transition-colors hover:border-[var(--wl-accent)] hover:text-[var(--wl-accent-text)]"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          </div>
        )}
      </div>

      {/* Highlighted Personal Atelier Raffle Ticket (1-3 matches) */}
      {highlightedMatches.length > 0 && (
        <section className="mt-5 space-y-3" aria-label="บัตรหมายเลขลูกบอลที่ค้นพบ">
          {highlightedMatches.map((person) => (
            <div
              key={person.id}
              className="border border-[var(--wl-accent)] bg-[var(--wl-surface)] [box-shadow:var(--wl-shadow-card)]"
            >
              <div className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-[var(--wl-text-muted)]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400 [html[data-theme='light']_&]:text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      มีสิทธิ์ร่วมจับรางวัล
                    </span>
                    <span className="h-3 w-px bg-[var(--wl-border-strong)]" />
                    <span className="tabular-nums font-mono">
                      รหัสพนักงาน {person.id}
                    </span>
                  </div>

                  <h2 className="font-thai text-2xl font-semibold tracking-tight text-[var(--wl-text)] sm:text-3xl">
                    {person.name}
                  </h2>

                  <div className="font-thai text-sm text-[var(--wl-text-muted)] sm:text-base">
                    {formatDepartment(person.department)}
                  </div>
                </div>

                <div className="flex shrink-0 items-baseline justify-between gap-3 border-t border-[var(--wl-border)] pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:border-l sm:pt-0 sm:pl-7">
                  <span className="text-xs text-[var(--wl-text-muted)]">
                    หมายเลขลูกบอลของคุณ
                  </span>
                  <div className="tabular-nums font-thai text-4xl font-semibold leading-none tracking-tight text-[var(--wl-accent-light)] sm:text-5xl">
                    #{person.ballLabel}
                  </div>
                  <span className="hidden text-[11px] text-[var(--wl-text-muted)] sm:inline">
                    จำเลขนี้ไว้รอลุ้นบนจอเวที
                  </span>
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Read-Only Directory List */}
      <div className="mt-5 flex-1 border border-[var(--wl-border)] bg-[var(--wl-surface)]">
        {/* Desktop Table View */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--wl-border)] bg-[var(--wl-bg-secondary)]/55 text-xs font-medium text-[var(--wl-text-muted)]">
              <tr>
                <th className="w-28 px-5 py-3">เลขลูกบอล</th>
                <th className="w-36 px-4 py-3">รหัสพนักงาน</th>
                <th className="px-4 py-3">ชื่อ-นามสกุล</th>
                <th className="px-4 py-3">แผนก</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--wl-border)]">
              {pageItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-16 text-center text-sm text-[var(--wl-text-muted)]"
                  >
                    <p className="font-medium text-[var(--wl-text)]">
                      ไม่พบรายชื่อที่ค้นหา
                    </p>
                    <p className="mt-1 text-xs">
                      กรุณาตรวจสอบตัวสะกด รหัสพนักงาน 7 หลัก หรือติดต่อทีมจัดงานหน้าเวที
                    </p>
                  </td>
                </tr>
              ) : (
                pageItems.map((p) => (
                  <tr
                    key={p.id}
                    className="transition-colors hover:bg-[var(--wl-accent)]/[0.06]"
                  >
                    <td className="tabular-nums px-5 py-3 font-mono text-sm font-semibold text-[var(--wl-accent-light)]">
                      #{p.ballLabel}
                    </td>
                    <td className="tabular-nums px-4 py-3 font-mono text-xs text-[var(--wl-text-muted)]">
                      {p.id}
                    </td>
                    <td className="font-thai px-4 py-3 font-medium text-[var(--wl-text)]">
                      {p.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--wl-text-muted)]">
                      {formatDepartment(p.department)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Row View */}
        <div className="divide-y divide-[var(--wl-border)] md:hidden">
          {pageItems.length === 0 ? (
            <div className="px-5 py-14 text-center text-sm text-[var(--wl-text-muted)]">
              <p className="font-medium text-[var(--wl-text)]">
                ไม่พบรายชื่อที่ค้นหา
              </p>
              <p className="mt-1 text-xs">
                กรุณาตรวจสอบตัวสะกด รหัสพนักงาน หรือติดต่อทีมจัดงานหน้าเวที
              </p>
            </div>
          ) : (
            pageItems.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <div className="font-thai truncate text-base font-medium text-[var(--wl-text)]">
                    {p.name}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--wl-text-muted)]">
                    <span className="tabular-nums font-mono">{p.id}</span>
                    <span>·</span>
                    <span>{formatDepartment(p.department)}</span>
                  </div>
                </div>

                <div className="tabular-nums shrink-0 border border-[var(--wl-border)] bg-[var(--wl-bg)]/45 px-2.5 py-1 font-mono text-sm font-semibold text-[var(--wl-accent-light)]">
                  #{p.ballLabel}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination Footer with Comfortable Touch Targets */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--wl-border)] px-4 py-3 text-xs text-[var(--wl-text-muted)] sm:px-5">
          <span className="tabular-nums">
            แสดง {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filtered.length)} จาก{" "}
            {filtered.length} รายชื่อ
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-[38px] cursor-pointer border border-[var(--wl-border)] px-3.5 py-1.5 text-[var(--wl-text)] transition-colors hover:border-[var(--wl-accent)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              ก่อนหน้า
            </button>
            <span className="tabular-nums px-1.5">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-[38px] cursor-pointer border border-[var(--wl-border)] px-3.5 py-1.5 text-[var(--wl-text)] transition-colors hover:border-[var(--wl-accent)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              ถัดไป
            </button>
          </div>
        </div>
      </div>

      {/* Quiet Footer with Discreet Admin Entry */}
      <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--wl-border)] pt-4 text-xs text-[var(--wl-text-muted)]">
        <span>
          {THEME_CONFIG.eventHeadline} · ข้อมูลรายชื่อสำหรับการตรวจสอบเท่านั้น
        </span>
        {isAdmin ? (
          <Link
            to="/draw"
            className="inline-flex items-center gap-1.5 font-medium text-[var(--wl-accent-light)] hover:underline"
          >
            <span>กลับหน้าเวทีจับรางวัล</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-[var(--wl-text-muted)] transition-colors hover:text-[var(--wl-text)]"
          >
            <Lock className="h-3 w-3" />
            <span>สำหรับผู้จัดงาน (Admin)</span>
          </Link>
        )}
      </footer>
    </div>
  );
}
