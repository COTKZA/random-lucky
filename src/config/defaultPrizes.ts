import type { Prize } from "@/types/lottery";

export const DEFAULT_PRIZES: Prize[] = [
  {
    id: "prize-consolation",
    name: "รางวัลปลอบใจ",
    count: 10,
    tier: "small",
  },
  {
    id: "prize-second",
    name: "รางวัลที่ 2",
    count: 5,
    tier: "medium",
  },
  {
    id: "prize-grand",
    name: "รางวัลใหญ่",
    count: 3,
    tier: "grand",
  },
];
