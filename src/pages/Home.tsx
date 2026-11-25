import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChristmasBackdrop } from "@/components/ChristmasBackdrop";
import {
  ConfettiCanvas,
  type ConfettiCanvasHandle,
} from "@/components/ConfettiCanvas";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  Scene3DCanvas,
  type Scene3DCanvasHandle,
} from "@/components/Scene3DCanvas";
import { StageHud } from "@/components/StageHud";
import { ToastContainer } from "@/components/ToastContainer";
import { SoundEngine } from "@/engines/soundEngine";
import { useLuckyDraw } from "@/hooks/useLuckyDraw";
import { useToasts } from "@/hooks/useToasts";
import type {
  ConfirmDialogOptions,
  MachineHudSnapshot,
} from "@/types/luckyDraw";

const LazyWinnerModal = lazy(() =>
  import("@/components/WinnerModal").then((mod) => ({
    default: mod.WinnerModal,
  })),
);

const LazyAdminDrawer = lazy(() =>
  import("@/components/AdminDrawer").then((mod) => ({
    default: mod.AdminDrawer,
  })),
);

const LazyHistoryModal = lazy(() =>
  import("@/components/HistoryModal").then((mod) => ({
    default: mod.HistoryModal,
  })),
);

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export default function Home() {
  const {
    participants,
    history,
    excludedParticipants,
    settings,
    departmentStats,
    remainingCount,
    totalCount,
    totalWinnersCount,
    prizeAwardedCounts,
    activePrizeTotal,
    activePrizeRemaining,
    isDrawing,
    activeRecord,
    lockDraw,
    unlockDraw,
    commitDrawWinners,
    closeWinnerModal,
    updateSettings,
    addPrizePreset,
    updatePrizePreset,
    deletePrizePreset,
    reorderPrizePreset,
    selectNextAvailablePrize,
    rerollWinner,
    undoLastRound,
    forfeitWinner,
    forfeitRoundForRedraw,
    restoreExcludedParticipant,
    clearExcludedParticipants,
    replaceParticipants,
    resetToSampleParticipants,
    clearHistory,
    exportHistoryCsv,
  } = useLuckyDraw();

  const { toasts, addToast, dismissToast } = useToasts();
  const [adminOpen, setAdminOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] =
    useState<ConfirmDialogOptions | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const sceneRef = useRef<Scene3DCanvasHandle | null>(null);
  const confettiRef = useRef<ConfettiCanvasHandle | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const pendingAutoRedrawRef = useRef(false);

  const handlePlayTimerTick = useCallback((urgent: boolean) => {
    soundRef.current?.playTimerTick(urgent);
  }, []);

  useEffect(() => {
    const sound = new SoundEngine(settings.soundEnabled);
    soundRef.current = sound;
    return () => {
      sound.dispose();
      soundRef.current = null;
    };
    // Only instantiate and dispose SoundEngine once on mount/unmount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    soundRef.current?.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const machineSnapshot = useMemo<MachineHudSnapshot>(
    () => ({
      prizeName: settings.prizeName,
      remainingCount,
      totalCount,
      drawCount: settings.drawCount,
      isDrawing,
      prizeRemaining: activePrizeRemaining,
      prizeTotal: activePrizeTotal,
    }),
    [
      settings.prizeName,
      settings.drawCount,
      remainingCount,
      totalCount,
      isDrawing,
      activePrizeRemaining,
      activePrizeTotal,
    ],
  );

  const handleStartDraw = useCallback(async () => {
    if (activePrizeRemaining !== null && activePrizeRemaining <= 0) {
      addToast(
        `รางวัล "${settings.prizeName}" แจกครบจำนวนแล้ว กรุณาเลือกรางวัลอื่นหรือเพิ่มจำนวนรางวัล`,
        "warning",
      );
      return;
    }

    if (remainingCount === 0) {
      addToast(
        settings.selectedDepartments.length > 0
          ? "ไม่มีผู้มีสิทธิ์คงเหลือในแผนกที่เลือก กรุณาปรับตัวกรองแผนก"
          : "ไม่มีผู้มีสิทธิ์คงเหลือ กรุณาเพิ่มรายชื่อหรือล้างประวัติการสุ่ม",
        "warning",
      );
      return;
    }

    if (!lockDraw()) {
      return;
    }

    closeWinnerModal();

    try {
      const sound = soundRef.current;
      if (sceneRef.current && sound) {
        await sceneRef.current.playDrawSequence(sound, {
          shakeCount: settings.capsuleShakeCount,
          speed: settings.animationSpeed,
        });
      }

      const outcome = commitDrawWinners();
      if (!outcome) {
        addToast("ไม่สามารถสุ่มผู้โชคดีได้ กรุณาตรวจสอบรายชื่อ", "warning");
        return;
      }

      confettiRef.current?.burst(outcome.record.winners.length > 1 ? 1.25 : 1);
      soundRef.current?.playFanfare();

      if (outcome.autoAdvancedTo) {
        addToast(
          `รางวัลนี้แจกครบแล้ว เลื่อนไป "${outcome.autoAdvancedTo}" อัตโนมัติ`,
          "info",
          4500,
        );
      }
    } finally {
      unlockDraw();
    }
  }, [
    activePrizeRemaining,
    addToast,
    closeWinnerModal,
    commitDrawWinners,
    lockDraw,
    remainingCount,
    settings.animationSpeed,
    settings.capsuleShakeCount,
    settings.prizeName,
    settings.selectedDepartments.length,
    unlockDraw,
  ]);

  const handleKnobClick = useCallback(() => {
    void handleStartDraw();
  }, [handleStartDraw]);

  const handleCloseWinnerModal = useCallback(() => {
    closeWinnerModal();
    sceneRef.current?.resetHeroCapsule();
  }, [closeWinnerModal]);

  const handleSpinAgain = useCallback(() => {
    sceneRef.current?.resetHeroCapsule();
    void handleStartDraw();
  }, [handleStartDraw]);

  const handleToggleSound = useCallback(() => {
    const next = !settings.soundEnabled;
    updateSettings({ soundEnabled: next });
    addToast(next ? "เปิดเสียงเอฟเฟกต์แล้ว" : "ปิดเสียงเอฟเฟกต์แล้ว", "info");
  }, [addToast, settings.soundEnabled, updateSettings]);

  const handleResetCamera = useCallback(() => {
    sceneRef.current?.resetCamera();
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      addToast("เบราว์เซอร์ไม่อนุญาตให้สลับโหมดเต็มจอในขณะนี้", "warning");
    }
  }, [addToast]);

  const handleToggleFullscreenClick = useCallback(() => {
    void handleToggleFullscreen();
  }, [handleToggleFullscreen]);

  const handleOpenAdmin = useCallback(() => {
    setAdminOpen(true);
  }, []);

  const handleCloseAdmin = useCallback(() => {
    setAdminOpen(false);
  }, []);

  const handleOpenHistory = useCallback(() => {
    setHistoryOpen(true);
  }, []);

  const handleCloseHistory = useCallback(() => {
    setHistoryOpen(false);
  }, []);

  useEffect(() => {
    if (!pendingAutoRedrawRef.current || isDrawing || activeRecord) {
      return;
    }
    pendingAutoRedrawRef.current = false;
    void handleStartDraw();
  }, [activeRecord, handleStartDraw, isDrawing]);

  const handleClaimTimerTimeout = useCallback(
    (recordId: string) => {
      soundRef.current?.playTimerEnd();
      if (!settings.claimTimerAutoRedraw) {
        addToast("หมดเวลารายงานตัวผู้โชคดีแล้ว!", "warning", 4000);
        return;
      }

      const eligibleAfterForfeit =
        activeRecord && activeRecord.id === recordId
          ? settings.noRepeat
            ? remainingCount
            : Math.max(0, remainingCount - activeRecord.winners.length)
          : remainingCount;

      if (eligibleAfterForfeit <= 0) {
        addToast(
          "หมดเวลารายงานตัว แต่ไม่มีผู้มีสิทธิ์คงเหลือสำหรับสุ่มใหม่",
          "warning",
          4500,
        );
        return;
      }

      const res = forfeitRoundForRedraw(recordId);
      if (!res.ok) {
        return;
      }
      sceneRef.current?.resetHeroCapsule();
      addToast(
        "หมดเวลารายงานตัว! กำลังสุ่มผู้โชคดีใหม่ทันที...",
        "warning",
        3500,
      );
      pendingAutoRedrawRef.current = true;
    },
    [
      activeRecord,
      addToast,
      forfeitRoundForRedraw,
      remainingCount,
      settings.claimTimerAutoRedraw,
      settings.noRepeat,
    ],
  );

  const handleForfeitWinner = useCallback(
    (recordId: string, winnerIndex: number) => {
      const res = forfeitWinner(recordId, winnerIndex, true);
      if (!res.ok || !res.forfeited) {
        return;
      }
      if (res.roundRemoved) {
        sceneRef.current?.resetHeroCapsule();
      }
      addToast(
        `ผู้โชคดี "${res.forfeited.name}" สละสิทธิ์รับรางวัลแล้ว (คืนจำนวนรางวัล 1 สิทธิ์)`,
        "info",
        4000,
      );
    },
    [addToast, forfeitWinner],
  );

  const handleSaveParticipants = useCallback(
    (list: string[], toastMessage?: string) => {
      replaceParticipants(list);
      addToast(
        toastMessage ??
          `บันทึกรายชื่อสำเร็จ ${list.length.toLocaleString("th-TH")} คน`,
        "success",
      );
    },
    [addToast, replaceParticipants],
  );

  const handleRequestResetSample = useCallback(() => {
    setConfirmDialog({
      title: "รีเซ็ตเป็นรายชื่อพนักงานตั้งต้น?",
      message:
        "รายชื่อปัจจุบันทั้งหมดจะถูกแทนที่ด้วยรายชื่อพนักงานของบริษัท The Carpet Maker Thailand ชุดตั้งต้นทั้งหมด",
      confirmLabel: "รีเซ็ตรายชื่อ",
      tone: "gold",
      onConfirm: () => {
        const count = resetToSampleParticipants();
        addToast(
          `รีเซ็ตเป็นรายชื่อพนักงานตั้งต้น ${count.toLocaleString("th-TH")} คนแล้ว`,
          "success",
        );
      },
    });
  }, [addToast, resetToSampleParticipants]);

  const handleRequestClearHistory = useCallback(() => {
    setConfirmDialog({
      title: "ยืนยันการล้างประวัติการสุ่ม?",
      message:
        "ประวัติการสุ่มรางวัลทั้งหมดจะถูกลบ และผู้ที่เคยได้รับรางวัลจะกลับมามีสิทธิ์ลุ้นใหม่อีกครั้ง",
      confirmLabel: "ล้างประวัติทั้งหมด",
      tone: "danger",
      onConfirm: () => {
        clearHistory();
        sceneRef.current?.resetHeroCapsule();
        addToast("ล้างประวัติการสุ่มทั้งหมดเรียบร้อยแล้ว", "success");
      },
    });
  }, [addToast, clearHistory]);

  const handleRequestUndoLastRound = useCallback(() => {
    if (history.length === 0) return;
    const latest = history[0];
    setConfirmDialog({
      title: `ยกเลิกผลการสุ่มรอบที่ ${latest.round}?`,
      message: `รายชื่อผู้โชคดีในรอบที่ ${latest.round} (${latest.winners.length} คน) จะถูกคืนสิทธิ์กลับเข้าสู่ตู้กาชาปอง`,
      confirmLabel: "ยืนยันย้อนกลับรอบล่าสุด",
      tone: "gold",
      onConfirm: () => {
        const undone = undoLastRound();
        if (undone) {
          sceneRef.current?.resetHeroCapsule();
          addToast(
            `ยกเลิกผลการสุ่มรอบที่ ${undone.round} แล้ว`,
            "info",
          );
        }
      },
    });
  }, [addToast, history, undoLastRound]);

  const handleRerollWinner = useCallback(
    (recordId: string, winnerIndex: number) => {
      const res = rerollWinner(recordId, winnerIndex, true);
      if (!res.ok || !res.replacement || !res.absent) {
        addToast("ไม่มีผู้มีสิทธิ์คงเหลือสำหรับสุ่มแทน", "warning");
        return;
      }
      soundRef.current?.playFanfare();
      confettiRef.current?.burst(0.75);
      addToast(
        `สละสิทธิ์ "${res.absent.name}" → สุ่มได้ "${res.replacement.name}" แทนแล้ว`,
        "success",
        4500,
      );
    },
    [addToast, rerollWinner],
  );

  const handleSelectNextPrize = useCallback(() => {
    const next = selectNextAvailablePrize();
    if (!next) {
      addToast("ทุกรางวัลในคิวแจกครบจำนวนแล้ว", "warning");
      return;
    }
    addToast(`เปลี่ยนเป็นรางวัล "${next}" แล้ว`, "success");
  }, [addToast, selectNextAvailablePrize]);

  const handleRestoreExcluded = useCallback(
    (raw: string) => {
      restoreExcludedParticipant(raw);
      addToast("คืนสิทธิ์ผู้มีสิทธิ์เข้าสู่การสุ่มแล้ว", "info");
    },
    [addToast, restoreExcludedParticipant],
  );

  const handleClearExcluded = useCallback(() => {
    clearExcludedParticipants();
    addToast("คืนสิทธิ์ผู้สละสิทธิ์ทั้งหมดเรียบร้อยแล้ว", "success");
  }, [addToast, clearExcludedParticipants]);

  const handleExportCsv = useCallback(() => {
    exportHistoryCsv();
    addToast("ส่งออกผลรางวัลเป็นไฟล์ CSV แล้ว", "success");
  }, [addToast, exportHistoryCsv]);

  const handleImportError = useCallback(
    (msg: string) => {
      addToast(msg, "error");
    },
    [addToast],
  );

  const handleAddPrizePreset = useCallback(
    (name: string, quantity: number): boolean => {
      const res = addPrizePreset(name, quantity);
      if (!res.ok) {
        const msg =
          res.reason === "duplicate"
            ? "มีชื่อรางวัลนี้อยู่ในรายการแล้ว"
            : res.reason === "invalidQuantity"
              ? "กรุณาระบุจำนวนรางวัลตั้งแต่ 1 ขึ้นไป"
              : "กรุณาระบุชื่อรางวัลก่อนเพิ่ม";
        addToast(msg, "warning");
        return false;
      }
      addToast(
        `เพิ่มรางวัล "${name.trim()}" (${quantity} รางวัล) แล้ว`,
        "success",
      );
      return true;
    },
    [addPrizePreset, addToast],
  );

  const handleUpdatePrizePreset = useCallback(
    (index: number, newName: string, newQuantity: number): boolean => {
      const res = updatePrizePreset(index, newName, newQuantity);
      if (!res.ok) {
        const msg =
          res.reason === "duplicate"
            ? "มีชื่อรางวัลนี้อยู่ในรายการแล้ว"
            : res.reason === "invalidQuantity"
              ? "กรุณาระบุจำนวนรางวัลตั้งแต่ 1 ขึ้นไป"
              : "กรุณาระบุชื่อรางวัลให้ถูกต้อง";
        addToast(msg, "warning");
        return false;
      }
      addToast(
        `อัปเดต "${newName.trim()}" (${newQuantity} รางวัล) แล้ว`,
        "success",
      );
      return true;
    },
    [addToast, updatePrizePreset],
  );

  const handleDeletePrizePreset = useCallback(
    (index: number) => {
      const res = deletePrizePreset(index);
      if (!res.ok) {
        addToast("ต้องมีรายการรางวัลอย่างน้อย 1 รายการ", "warning");
        return;
      }
      addToast("ลบรายการรางวัลเรียบร้อยแล้ว", "info");
    },
    [addToast, deletePrizePreset],
  );

  // Global keyboard shortcuts: Space to draw, Escape to dismiss overlays
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (confirmDialog) {
          event.preventDefault();
          setConfirmDialog(null);
          return;
        }
        if (activeRecord) {
          event.preventDefault();
          handleCloseWinnerModal();
          return;
        }
        if (historyOpen) {
          event.preventDefault();
          setHistoryOpen(false);
          return;
        }
        if (adminOpen) {
          event.preventDefault();
          setAdminOpen(false);
        }
        return;
      }

      if (event.code === "Space" && !event.repeat) {
        if (
          isEditableElement(event.target) ||
          confirmDialog ||
          historyOpen ||
          adminOpen ||
          activeRecord ||
          isDrawing
        ) {
          return;
        }
        event.preventDefault();
        void handleStartDraw();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    activeRecord,
    adminOpen,
    confirmDialog,
    handleCloseWinnerModal,
    handleStartDraw,
    historyOpen,
    isDrawing,
  ]);

  return (
    <main className="relative h-dvh w-screen overflow-hidden select-none">
      {/* 2D Atmospheric Christmas Backdrop */}
      <ChristmasBackdrop theme={settings.backgroundTheme} />

      {/* 3D Interactive Gacha Stage */}
      <Scene3DCanvas
        ref={sceneRef}
        snapshot={machineSnapshot}
        onKnobClick={handleKnobClick}
      />

      {/* Confetti Celebration Overlay */}
      <ConfettiCanvas ref={confettiRef} />

      {/* Stage HUD */}
      <StageHud
        prizeName={settings.prizeName}
        prizeRemaining={activePrizeRemaining}
        prizeTotal={activePrizeTotal}
        remainingCount={remainingCount}
        totalCount={totalCount}
        totalWinnersCount={totalWinnersCount}
        selectedDepartmentCount={settings.selectedDepartments.length}
        soundEnabled={settings.soundEnabled}
        isFullscreen={isFullscreen}
        isDrawing={isDrawing}
        onToggleSound={handleToggleSound}
        onResetCamera={handleResetCamera}
        onToggleFullscreen={handleToggleFullscreenClick}
        onOpenHistory={handleOpenHistory}
        onOpenAdmin={handleOpenAdmin}
      />

      {/* Lazy-Loaded Winner Celebration Modal */}
      {activeRecord ? (
        <Suspense fallback={null}>
          <LazyWinnerModal
            record={activeRecord}
            remainingCount={remainingCount}
            prizeRemaining={activePrizeRemaining}
            prizeTotal={activePrizeTotal}
            claimTimerEnabled={settings.claimTimerEnabled}
            claimTimerSeconds={settings.claimTimerSeconds}
            claimTimerAutoStart={settings.claimTimerAutoStart}
            claimTimerAutoRedraw={settings.claimTimerAutoRedraw}
            onClose={handleCloseWinnerModal}
            onSpinAgain={handleSpinAgain}
            onForfeitWinner={handleForfeitWinner}
            onPlayTimerTick={handlePlayTimerTick}
            onClaimTimerTimeout={handleClaimTimerTimeout}
          />
        </Suspense>
      ) : null}

      {/* Lazy-Loaded Draw History Modal */}
      {historyOpen ? (
        <Suspense fallback={null}>
          <LazyHistoryModal
            open={historyOpen}
            history={history}
            remainingCount={remainingCount}
            totalWinnersCount={totalWinnersCount}
            isDrawing={isDrawing}
            onClose={handleCloseHistory}
            onExportCsv={handleExportCsv}
            onRerollWinner={handleRerollWinner}
            onRequestUndoLastRound={handleRequestUndoLastRound}
            onRequestClearHistory={handleRequestClearHistory}
          />
        </Suspense>
      ) : null}

      {/* Lazy-Loaded Admin Slide-Over Drawer */}
      {adminOpen ? (
        <Suspense fallback={null}>
          <LazyAdminDrawer
            open={adminOpen}
            participants={participants}
            historyCount={history.length}
            excludedParticipants={excludedParticipants}
            departmentStats={departmentStats}
            settings={settings}
            totalCount={totalCount}
            remainingCount={remainingCount}
            totalWinnersCount={totalWinnersCount}
            prizeAwardedCounts={prizeAwardedCounts}
            isDrawing={isDrawing}
            onClose={handleCloseAdmin}
            onUpdateSettings={updateSettings}
            onAddPrizePreset={handleAddPrizePreset}
            onUpdatePrizePreset={handleUpdatePrizePreset}
            onDeletePrizePreset={handleDeletePrizePreset}
            onReorderPrizePreset={reorderPrizePreset}
            onSelectNextPrize={handleSelectNextPrize}
            onRequestUndoLastRound={handleRequestUndoLastRound}
            onRestoreExcluded={handleRestoreExcluded}
            onClearExcluded={handleClearExcluded}
            onSaveParticipants={handleSaveParticipants}
            onRequestResetSample={handleRequestResetSample}
            onRequestClearHistory={handleRequestClearHistory}
            onImportError={handleImportError}
          />
        </Suspense>
      ) : null}

      {/* Custom Confirmation Dialog */}
      <ConfirmDialog
        dialog={confirmDialog}
        onClose={() => setConfirmDialog(null)}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </main>
  );
}
