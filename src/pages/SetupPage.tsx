import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { ParticipantManager } from "@/components/setup/ParticipantManager";
import { PrizeManager } from "@/components/setup/PrizeManager";
import { RulesPanel } from "@/components/setup/RulesPanel";
import { useLottery } from "@/context/LotteryContext";

type SetupTab = "participants" | "prizes" | "rules";

export function SetupPage() {
  const { state, eligibleParticipants } = useLottery();
  const [activeTab, setActiveTab] = useState<SetupTab>("participants");

  const presentCount = state.participants.filter((p) => p.present).length;
  const totalPrizes = state.prizes.reduce((sum, p) => sum + p.count, 0);

  const tabClass = (tab: SetupTab) =>
    `cursor-pointer border-b-2 px-1 pb-3 font-thai text-sm font-medium transition-colors ${
      activeTab === tab
        ? "border-[var(--wl-accent)] text-[var(--wl-text)] [html[data-theme='light']_&]:border-[#343b53]"
        : "border-transparent text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
    }`;

  return (
    <div className="mx-auto w-full max-w-[1520px] flex-1 space-y-6 px-6 py-7">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-thai text-2xl font-semibold tracking-tight text-[var(--wl-text)]">
            ตั้งค่ารายชื่อ รางวัล และกติกา
          </h1>
          <p className="mt-1 text-xs text-[var(--wl-text-muted)]">
            จัดการรายชื่อผู้เข้าร่วมงาน ลำดับรางวัล และตรวจสอบรายงานข้อมูลก่อนเปิดเวที
          </p>
        </div>

        <Link
          to="/draw"
          className="btn-atelier-primary inline-flex items-center gap-2.5 px-5 py-2.5 font-thai text-sm font-semibold"
        >
          <span>ไปหน้าจับรางวัล</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Compact Horizontal Summary Strip (hairline border-collapsed at all breakpoints) */}
      <div className="grid grid-cols-2 gap-px border border-[var(--wl-border)] bg-[var(--wl-border)] sm:grid-cols-4">
        <div className="bg-[var(--wl-surface)] px-5 py-3.5">
          <div className="text-xs text-[var(--wl-text-muted)]">รายชื่อทั้งหมด</div>
          <div className="tabular-nums font-thai mt-1 text-xl font-semibold text-[var(--wl-text)]">
            {state.participants.length} คน
          </div>
        </div>
        <div className="bg-[var(--wl-surface)] px-5 py-3.5">
          <div className="text-xs text-[var(--wl-text-muted)]">
            มาร่วมงาน / พร้อมสุ่ม
          </div>
          <div className="tabular-nums font-thai mt-1 text-xl font-semibold text-[var(--wl-text)]">
            {presentCount}{" "}
            <span className="text-sm font-normal text-[var(--wl-text-muted)]">
              / {eligibleParticipants.length} ลูก
            </span>
          </div>
        </div>
        <div className="bg-[var(--wl-surface)] px-5 py-3.5">
          <div className="text-xs text-[var(--wl-text-muted)]">
            รางวัลทั้งหมด ({state.prizes.length} หมวด)
          </div>
          <div className="tabular-nums font-thai mt-1 text-xl font-semibold text-[var(--wl-text)]">
            {totalPrizes} รางวัล
          </div>
        </div>
        <div className="bg-[var(--wl-surface)] px-5 py-3.5">
          <div className="text-xs text-[var(--wl-text-muted)]">แจกไปแล้ว</div>
          <div className="tabular-nums font-thai mt-1 text-xl font-semibold text-[var(--wl-accent-text)]">
            {state.winners.length} รางวัล
          </div>
        </div>
      </div>

      {/* Underline Tab Navigation */}
      <div
        role="tablist"
        aria-label="หมวดการตั้งค่า"
        className="flex flex-wrap gap-6 border-b border-[var(--wl-border)] sm:gap-7"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "participants"}
          onClick={() => setActiveTab("participants")}
          className={tabClass("participants")}
        >
          รายชื่อผู้ร่วมงาน{" "}
          <span className="tabular-nums ml-1 text-xs text-[var(--wl-text-muted)]">
            {state.participants.length}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "prizes"}
          onClick={() => setActiveTab("prizes")}
          className={tabClass("prizes")}
        >
          รายการรางวัล{" "}
          <span className="tabular-nums ml-1 text-xs text-[var(--wl-text-muted)]">
            {state.prizes.length}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "rules"}
          onClick={() => setActiveTab("rules")}
          className={tabClass("rules")}
        >
          กติกา ธีม และรีเซ็ต
        </button>
      </div>

      {/* Active Tab Content */}
      <div>
        {activeTab === "participants" && <ParticipantManager />}
        {activeTab === "prizes" && <PrizeManager />}
        {activeTab === "rules" && <RulesPanel />}
      </div>
    </div>
  );
}
