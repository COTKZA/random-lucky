import { describe, expect, it } from "vitest";
import {
  formatCountdownDisplay,
  formatSecondsClock,
  formatStopwatchDisplay,
  parseMinutesSecondsToTotalSeconds,
  sanitizeTimerSeconds,
} from "@/utils/timer";

describe("timer utilities", () => {
  it("formats whole seconds into MM:SS and H:MM:SS", () => {
    expect(formatSecondsClock(0)).toBe("00:00");
    expect(formatSecondsClock(-15)).toBe("00:00");
    expect(formatSecondsClock(Number.NaN)).toBe("00:00");
    expect(formatSecondsClock(5)).toBe("00:05");
    expect(formatSecondsClock(65)).toBe("01:05");
    expect(formatSecondsClock(3599)).toBe("59:59");
    expect(formatSecondsClock(3600)).toBe("1:00:00");
    expect(formatSecondsClock(3665)).toBe("1:01:05");
  });

  it("formats countdown ms with ceil so 00:00 appears only at zero", () => {
    expect(formatCountdownDisplay(0)).toBe("00:00");
    expect(formatCountdownDisplay(-250)).toBe("00:00");
    expect(formatCountdownDisplay(Number.NaN)).toBe("00:00");
    expect(formatCountdownDisplay(1)).toBe("00:01");
    expect(formatCountdownDisplay(999)).toBe("00:01");
    expect(formatCountdownDisplay(1000)).toBe("00:01");
    expect(formatCountdownDisplay(1001)).toBe("00:02");
    expect(formatCountdownDisplay(30000)).toBe("00:30");
    expect(formatCountdownDisplay(3600000)).toBe("1:00:00");
  });

  it("formats stopwatch ms with floor and optional tenths", () => {
    expect(formatStopwatchDisplay(0)).toBe("00:00");
    expect(formatStopwatchDisplay(-100)).toBe("00:00");
    expect(formatStopwatchDisplay(999)).toBe("00:00");
    expect(formatStopwatchDisplay(1250)).toBe("00:01");
    expect(formatStopwatchDisplay(0, true)).toBe("00:00.0");
    expect(formatStopwatchDisplay(1290, true)).toBe("00:01.2");
    expect(formatStopwatchDisplay(65950, true)).toBe("01:05.9");
  });

  it("sanitizes and clamps timer seconds", () => {
    expect(sanitizeTimerSeconds(30, 30)).toBe(30);
    expect(sanitizeTimerSeconds(1, 30, 5, 300)).toBe(5);
    expect(sanitizeTimerSeconds(-10, 30, 5, 300)).toBe(5);
    expect(sanitizeTimerSeconds(9999, 30, 5, 300)).toBe(300);
    expect(sanitizeTimerSeconds(45.9, 30, 5, 300)).toBe(45);
    expect(sanitizeTimerSeconds(Number.NaN, 30)).toBe(30);
    expect(sanitizeTimerSeconds(Number.POSITIVE_INFINITY, 30)).toBe(30);
  });

  it("combines minutes and seconds into clamped total seconds", () => {
    expect(parseMinutesSecondsToTotalSeconds(0, 0)).toBe(1);
    expect(parseMinutesSecondsToTotalSeconds(-2, -5)).toBe(1);
    expect(parseMinutesSecondsToTotalSeconds(1, 30)).toBe(90);
    expect(parseMinutesSecondsToTotalSeconds(0, 75)).toBe(75);
    expect(parseMinutesSecondsToTotalSeconds(1000, 0, 35999)).toBe(35999);
  });
});
