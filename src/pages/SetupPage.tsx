import { ArrowRight, Settings, ShieldCheck, Trophy, Users } from "lucide-react";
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
    `flex items-center gap-2 rounded-xl px-4 py-2.5 font-thai text-sm font-semibold transition ${
      activeTab === tab
        ? "gold-metallic text-[#1E1B18] shadow"
        : "text-[var(--wl-text-muted)] hover:bg-white/5 hover:text-[var(--wl-text)]"
    }`;

  return (
    <div className="mx-auto w-full max-w-[1600px] flex-1 space-y-5 px-5 py-6">
      {/* Header & Summary KPIs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-thai flex items-center gap-2.5 text-2xl font-bold text-[var(--wl-accent-light)]">
            <Settings className="h-6 w-6" />
            <span>ตั้งค่ารายชื่อ รางวัล และกติกา</span>
          </h1>
          <p className="mt-0.5 text-xs text-[var(--wl-text-muted)]">
            จัดการผู้มาร่วมงาน ลำดับรางวัล และตรวจสอบรายงานการนำเข้าข้อมูลก่อนขึ้นเวที
          </p>
        </div>

        <Link
          to="/draw"
          className="gold-metallic flex items-center gap-2 rounded-full px-6 py-2.5 font-thai text-sm font-bold text-[#1E1B18] shadow-[0_0_24px_rgba(201,162,77,0.4)] transition hover:scale-[1.02]"
        >
          <span>พร้อมแล้ว ไปหน้าจับรางวัล</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85 p-4">
          <div className="text-xs text-[var(--wl-text-muted)]">รายชื่อทั้งหมด</div>
          <div className="font-thai mt-1 text-2xl font-bold text-[var(--wl-text)]">
            {state.participants.length} คน
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85 p-4">
          <div className="text-xs text-[var(--wl-text-muted)]">
            มาร่วมงาน / พร้อมสุ่มในตู้
          </div>
          <div className="font-thai mt-1 text-2xl font-bold text-emerald-400 [html[data-theme='light']_&]:text-emerald-700">
            {presentCount} / {eligibleParticipants.length} ลูก
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85 p-4">
          <div className="text-xs text-[var(--wl-text-muted)]">
            รางวัลทั้งหมด ({state.prizes.length} หมวด)
          </div>
          <div className="font-thai mt-1 text-2xl font-bold text-[var(--wl-accent-light)]">
            {totalPrizes} รางวัล
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85 p-4">
          <div className="text-xs text-[var(--wl-text-muted)]">แจกไปแล้ว</div>
          <div className="font-thai mt-1 text-2xl font-bold text-[var(--wl-text)]">
            {state.winners.length} รางวัล
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/75 p-1.5">
        <button
          type="button"
          onClick={() => setActiveTab("participants")}
          className={tabClass("participants")}
        >
          <Users className="h-4 w-4" />
          <span>รายชื่อผู้ร่วมงาน ({state.participants.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("prizes")}
          className={tabClass("prizes")}
        >
          <Trophy className="h-4 w-4" />
          <span>รายการรางวัล ({state.prizes.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("rules")}
          className={tabClass("rules")}
        >
          <ShieldCheck className="h-4 w-4" />
          <span>กติกา ธีม และรีเซ็ต</span>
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
