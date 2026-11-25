export type PrizeTier = "small" | "medium" | "grand";

export type ThemeMode = "dark" | "light";

export type DrawPhase =
  | "idle"
  | "cascading"
  | "agitating"
  | "spotlight"
  | "ascending"
  | "revealing";

export type DrawLogStatus = "confirmed" | "redrawn";

export interface Participant {
  /** Normalized unique identifier (from source id or auto-generated 1..N) */
  id: string;
  /** Short label rendered on the yarn ball (id or numeric index) */
  ballLabel: string;
  /** Full employee name (Thai UTF-8 supported) */
  name: string;
  /** Optional department / division name */
  department: string;
  /** Whether the participant is present at the party */
  present: boolean;
  /** True if drawn and skipped because absent (removed from chamber, no prize awarded) */
  disqualified?: boolean;
}

export interface Prize {
  id: string;
  name: string;
  count: number;
  tier: PrizeTier;
}

export interface WinnerRecord {
  recordId: string;
  prizeId: string;
  prizeName: string;
  prizeTier: PrizeTier;
  participantId: string;
  ballLabel: string;
  participantName: string;
  department: string;
  isGoldBall: boolean;
  drawnAt: string; // ISO timestamp
  batchId?: string;
}

export interface DrawLogEntry {
  logId: string;
  timestamp: string; // ISO timestamp
  prizeId: string;
  prizeName: string;
  prizeTier: PrizeTier;
  participantId: string;
  ballLabel: string;
  participantName: string;
  department: string;
  isGoldBall: boolean;
  status: DrawLogStatus;
  batchId?: string;
}

export interface SkippedItem {
  rowNumber: number; // 1-based index in raw array
  reason: string;
  preview: string;
}

export interface LoadReport {
  source: "data.json" | "upload";
  totalRaw: number;
  loadedCount: number;
  skippedCount: number;
  skippedItems: SkippedItem[];
  structureError?: string;
  loadedAt: string;
}

export interface DrawSettings {
  noDuplicateWinners: boolean;
  themeMode: ThemeMode;
  muted: boolean;
  volume: number; // 0..1
  windDurationSec: number; // 5..8
  batchSize: number; // 1, 3, 5, 10
  claimCountdownSec: number; // 0 = disabled, 5..180 seconds
}

export interface PendingDrawCandidate {
  participant: Participant;
  isGoldBall: boolean;
  prize: Prize;
  status: "pending" | "confirmed" | "redrawn";
}

export interface AppPersistedState {
  version: number;
  dataSignature?: string;
  participants: Participant[];
  loadReport: LoadReport;
  prizes: Prize[];
  activePrizeId: string;
  winners: WinnerRecord[];
  logs: DrawLogEntry[];
  goldenBallIds: string[];
  settings: DrawSettings;
}
