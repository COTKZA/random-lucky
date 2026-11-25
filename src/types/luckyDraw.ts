export type DrawCount = number;

export type AnimationSpeed = "slow" | "normal" | "fast";

export type CapsuleShakeCount = 0 | 3 | 5;

export type BackgroundTheme = "aurora-village" | "royal-gala" | "winter-minimal";

export interface DrawSequenceOptions {
  shakeCount: CapsuleShakeCount;
  speed: AnimationSpeed;
}

export interface Participant {
  raw: string;
  code: string;
  name: string;
  department: string;
}

export interface DrawRecord {
  id: string;
  round: number;
  timestamp: string;
  prizeName: string;
  winners: Participant[];
}

export interface PrizeItem {
  name: string;
  quantity: number;
}

export interface LuckyDrawSettings {
  prizeName: string;
  prizePresets: PrizeItem[];
  drawCount: DrawCount;
  noRepeat: boolean;
  soundEnabled: boolean;
  selectedDepartments: string[];
  autoAdvancePrize: boolean;
  capsuleShakeCount: CapsuleShakeCount;
  animationSpeed: AnimationSpeed;
  backgroundTheme: BackgroundTheme;
  claimTimerEnabled: boolean;
  claimTimerSeconds: number;
  claimTimerAutoStart: boolean;
  claimTimerAutoRedraw: boolean;
}

export interface PersistedLuckyDrawState {
  version: number;
  participants: string[];
  history: DrawRecord[];
  excludedParticipants: string[];
  settings: LuckyDrawSettings;
}

export interface MachineHudSnapshot {
  prizeName: string;
  remainingCount: number;
  totalCount: number;
  drawCount: DrawCount;
  isDrawing: boolean;
  prizeRemaining?: number | null;
  prizeTotal?: number | null;
}

export type ToastType = "info" | "success" | "warning" | "error";

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "gold";
  onConfirm: () => void;
}
