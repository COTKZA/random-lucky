import type {
  AnimationSpeed,
  BackgroundTheme,
  CapsuleShakeCount,
  PrizeItem,
} from "@/types/luckyDraw";

export const BRAND_COLORS = {
  navyDeepest: "#191C2C",
  navyDark: "#24283D",
  navyPrimary: "#363A55",
  navyHighlight: "#474C6D",
  navyGlow: "#585E84",
  studioFloor: "#22263B",

  goldDarkest: "#7E6E49",
  goldDark: "#9E8B5F",
  goldPrimary: "#B39F71",
  goldLight: "#D4C39A",
  goldChampagne: "#EFE6CE",

  white: "#FFFFFF",
  pearl: "#F1F1F3",
  pearlMuted: "#E0E0E3",

  ledReady: "#34D399",
  ledDrawing: "#D4C39A",

  christmasRed: "#B32636",
  christmasRedBright: "#D63447",
  christmasPine: "#1E5945",
  christmasPineLight: "#2A7359",
  snowWhite: "#F0F5FB",
  warmLight: "#FFE29A",

  hex: {
    navyDeepest: 0x191c2c,
    navyDark: 0x24283d,
    navyPrimary: 0x363a55,
    navyHighlight: 0x474c6d,
    navyGlow: 0x585e84,
    studioFloor: 0x22263b,
    goldDarkest: 0x7e6e49,
    goldDark: 0x9e8b5f,
    goldPrimary: 0xb39f71,
    goldLight: 0xd4c39a,
    goldChampagne: 0xefe6ce,
    white: 0xffffff,
    pearl: 0xf1f1f3,
    pearlMuted: 0xe0e0e3,
    ledReady: 0x34d399,
    ledDrawing: 0xd4c39a,
    christmasRed: 0xb32636,
    christmasRedBright: 0xd63447,
    christmasPine: 0x1e5945,
    christmasPineLight: 0x2a7359,
    snowWhite: 0xf0f5fb,
    warmLight: 0xffe29a,
  },
} as const;

export const COMPANY_NAME = "The Carpet Maker Thailand";
export const EVENT_TITLE = "New Year Lucky Draw 2027";
export const DEFAULT_PRIZE_NAME = "รางวัลพิเศษ New Year 2027";

export const PRIZE_PRESETS: readonly PrizeItem[] = [
  { name: "รางวัลใหญ่ Grand Prize 2027", quantity: 1 },
  { name: "รางวัลทองคำแท่ง / ทองรูปพรรณ", quantity: 3 },
  { name: "รางวัลพิเศษ New Year 2027", quantity: 10 },
  { name: "รางวัลขวัญใจพนักงาน", quantity: 20 },
];

export const SAMPLE_DEPARTMENTS: readonly string[] = [
  "ฝ่ายผลิต",
  "ฝ่ายออกแบบ",
  "ฝ่ายควบคุมคุณภาพ",
  "ฝ่ายย้อมสีและเส้นใย",
  "ฝ่ายคลังสินค้า",
  "ฝ่ายขายและการตลาด",
  "ฝ่ายบัญชีและการเงิน",
  "ฝ่ายทรัพยากรบุคคล",
  "ฝ่ายวิศวกรรม",
  "ฝ่ายไอที",
];

export const DRAW_COUNT_OPTIONS = [1, 3, 5, 10] as const;
export const SHAKE_COUNT_OPTIONS: readonly CapsuleShakeCount[] = [0, 3, 5];
export const ANIMATION_SPEED_OPTIONS: ReadonlyArray<{
  value: AnimationSpeed;
  label: string;
  multiplier: number;
}> = [
  { value: "slow", label: "ช้า", multiplier: 1.35 },
  { value: "normal", label: "ปกติ", multiplier: 1.0 },
  { value: "fast", label: "เร็ว", multiplier: 0.58 },
];

export const BACKGROUND_THEME_OPTIONS: ReadonlyArray<{
  value: BackgroundTheme;
  label: string;
  description: string;
  previewColors: readonly [string, string, string];
}> = [
  {
    value: "aurora-village",
    label: "แสงเหนือและหมู่บ้านหิมะ",
    description: "ท้องฟ้าแสงเหนือ หมู่บ้านคริสต์มาส สายไฟราว และเลื่อนซานต้า",
    previewColors: ["#0D1B2A", "#2A7359", "#D4C39A"],
  },
  {
    value: "royal-gala",
    label: "เวทีกาล่าม่านกำมะหยี่",
    description: "ม่านกำมะหยี่สีแดงเบอร์กันดี ม่านไฟทอง และโบเก้หรู",
    previewColors: ["#5A1220", "#24283D", "#FFE29A"],
  },
  {
    value: "winter-minimal",
    label: "ค่ำคืนฤดูหนาว (มินิมอล)",
    description: "พื้นหลังเรียบหรู ประหยัดพลังงานสำหรับโปรเจกเตอร์ทั่วไป",
    previewColors: ["#131726", "#2B3049", "#B39F71"],
  },
];
export const UNASSIGNED_DEPARTMENT_LABEL = "ไม่ระบุแผนก";
export const DEFAULT_SAMPLE_COUNT = 600;
export const STORAGE_KEY = "tcm_lucky_draw_2027_v1";
export const STORAGE_VERSION = 1;
