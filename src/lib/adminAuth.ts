const SESSION_KEY = "weave_of_luck_admin_session_v1";
const ATTEMPTS_KEY = "weave_of_luck_admin_attempts_v1";

const DEFAULT_FALLBACK_PIN = "202719";
const MAX_FAILED_ATTEMPTS = 5;
const COOLDOWN_MS = 15_000;

interface AttemptTracker {
  failed: number;
  lockedUntil: number;
}

function getConfiguredPin(): string {
  const envPin = (import.meta.env.VITE_ADMIN_PIN as string | undefined)?.trim();
  return envPin && envPin.length > 0 ? envPin : DEFAULT_FALLBACK_PIN;
}

function getConfiguredPinHash(): string | null {
  const envHash = (
    import.meta.env.VITE_ADMIN_PIN_HASH as string | undefined
  )?.trim();
  return envHash && envHash.length === 64 ? envHash.toLowerCase() : null;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function sha256Hex(input: string): Promise<string | null> {
  try {
    if (!globalThis.crypto?.subtle) {
      return null;
    }
    const bytes = new TextEncoder().encode(input);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
  } catch {
    return null;
  }
}

async function computeSessionToken(): Promise<string> {
  const base = getConfiguredPinHash() ?? `pin:${getConfiguredPin()}`;
  const hashed = await sha256Hex(`weave-of-luck-2027::${base}`);
  if (hashed) return hashed;
  // Deterministic fallback when subtle crypto is unavailable on plain HTTP LAN
  let h = 2166136261;
  for (let i = 0; i < base.length; i++) {
    h ^= base.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fallback-${(h >>> 0).toString(16)}`;
}

function readAttemptTracker(): AttemptTracker {
  try {
    const raw = window.sessionStorage.getItem(ATTEMPTS_KEY);
    if (!raw) return { failed: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<AttemptTracker>;
    return {
      failed: typeof parsed.failed === "number" ? parsed.failed : 0,
      lockedUntil:
        typeof parsed.lockedUntil === "number" ? parsed.lockedUntil : 0,
    };
  } catch {
    return { failed: 0, lockedUntil: 0 };
  }
}

function writeAttemptTracker(tracker: AttemptTracker): void {
  try {
    window.sessionStorage.setItem(ATTEMPTS_KEY, JSON.stringify(tracker));
  } catch {
    // Ignore storage errors
  }
}

export function getCooldownRemainingMs(): number {
  const tracker = readAttemptTracker();
  return Math.max(0, tracker.lockedUntil - Date.now());
}

export function hasStoredAdminSession(): boolean {
  try {
    return Boolean(window.sessionStorage.getItem(SESSION_KEY));
  } catch {
    return false;
  }
}

export async function validateStoredAdminSession(): Promise<boolean> {
  try {
    const stored = window.sessionStorage.getItem(SESSION_KEY);
    if (!stored) return false;
    const expected = await computeSessionToken();
    const valid = constantTimeEqual(stored, expected);
    if (!valid) {
      window.sessionStorage.removeItem(SESSION_KEY);
    }
    return valid;
  } catch {
    return false;
  }
}

export interface PinVerifyResult {
  ok: boolean;
  error?: string;
  cooldownMs?: number;
}

export async function verifyAndUnlockAdmin(
  inputPin: string,
): Promise<PinVerifyResult> {
  const remainingCooldown = getCooldownRemainingMs();
  if (remainingCooldown > 0) {
    return {
      ok: false,
      error: `ลองรหัสผิดหลายครั้ง กรุณารอ ${Math.ceil(remainingCooldown / 1000)} วินาที`,
      cooldownMs: remainingCooldown,
    };
  }

  const candidate = inputPin.trim();
  if (!candidate) {
    return { ok: false, error: "กรุณากรอกรหัสผ่าน PIN" };
  }

  const expectedHash = getConfiguredPinHash();
  let matched = false;

  if (expectedHash) {
    const candidateHash = await sha256Hex(candidate);
    matched = candidateHash !== null && constantTimeEqual(candidateHash, expectedHash);
  } else {
    const expectedPin = getConfiguredPin();
    const [candHash, expHash] = await Promise.all([
      sha256Hex(candidate),
      sha256Hex(expectedPin),
    ]);
    if (candHash && expHash) {
      matched = constantTimeEqual(candHash, expHash);
    } else {
      matched = constantTimeEqual(candidate, expectedPin);
    }
  }

  if (!matched) {
    const prev = readAttemptTracker();
    const nextFailed = prev.failed + 1;
    if (nextFailed >= MAX_FAILED_ATTEMPTS) {
      writeAttemptTracker({ failed: 0, lockedUntil: Date.now() + COOLDOWN_MS });
      return {
        ok: false,
        error: "รหัสผ่านไม่ถูกต้องครบ 5 ครั้ง กรุณารอ 15 วินาทีแล้วลองใหม่",
        cooldownMs: COOLDOWN_MS,
      };
    }
    writeAttemptTracker({ failed: nextFailed, lockedUntil: 0 });
    return {
      ok: false,
      error: `รหัสผ่าน PIN ไม่ถูกต้อง (เหลือสิทธิ์ลองอีก ${MAX_FAILED_ATTEMPTS - nextFailed} ครั้ง)`,
    };
  }

  try {
    const token = await computeSessionToken();
    window.sessionStorage.setItem(SESSION_KEY, token);
    window.sessionStorage.removeItem(ATTEMPTS_KEY);
  } catch {
    // Allow unlock in memory even if sessionStorage is restricted
  }

  return { ok: true };
}

export function clearAdminSession(): void {
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}
