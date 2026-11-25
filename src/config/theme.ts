import companyLogo from "@/assets/logo.png";

export interface ThemePalette {
  bg: string;
  bgSecondary: string;
  surface: string;
  surfaceElevated: string;
  text: string;
  textMuted: string;
  accentLight: string;
  accentText: string;
  border: string;
  borderStrong: string;
}

export interface AppThemeConfig {
  projectName: string;
  eventYear: string;
  eventHeadline: string;
  eventSubtitle: string;
  companyName: string;
  companyTagline: string;
  heritageMilestone: string;
  brandEthos: string;
  celebrationWish: string;
  /** Company logo shown on Welcome, Loom header plaque, and Reveal card */
  logoUrl: string;
  /**
   * Optional custom carpet photograph URL/import for the stage backdrop.
   * Leave empty ("") to use the built-in woven carpet SVG/CSS pattern.
   */
  backgroundImageUrl: string;
  fonts: {
    display: string;
    thai: string;
    body: string;
  };
  accent: {
    primary: string;
    light: string;
    dark: string;
    glow: string;
  };
  palettes: {
    dark: ThemePalette;
    light: ThemePalette;
  };
  yarnBalls: {
    /** Carpet Maker woven yarn palette: Cream, Sage Green, Terracotta, Deep Navy */
    regularColors: readonly [string, string, string, string];
    /** Special golden yarn color for 5-10 lucky golden balls & grand prize glow */
    goldColor: string;
    /** Number of golden yarn balls mixed into the 500 balls (5-10) */
    goldBallCount: number;
  };
  cabinet: {
    woodOuter: string;
    woodInner: string;
    brassLight: string;
    brassMid: string;
    brassDark: string;
    carpetBasePrimary: string;
    carpetBaseAccent: string;
  };
}

export const THEME_CONFIG: AppThemeConfig = {
  projectName: "The Carpet Maker (Thailand) Co., Ltd.",
  eventYear: "2027",
  eventHeadline: "Happy New Year 2027",
  eventSubtitle: "ยินดีต้อนรับปีใหม่ 2027",
  companyName: "The Carpet Maker (Thailand) Co., Ltd.",
  companyTagline: "Luxury Handcrafted Carpets • Est. 1986 • Ban Phai, Khon Kaen",
  heritageMilestone: "Est. 1986 · 41st Year · Ban Phai, Khon Kaen",
  brandEthos: "Better Carpet for Better Planet",
  celebrationWish: "ขอให้โชคดีตลอดปี 2027",
  logoUrl: companyLogo,
  backgroundImageUrl: "",
  fonts: {
    display: "'Playfair Display', Georgia, 'Times New Roman', serif",
    thai: "'Kanit', 'Prompt', 'Segoe UI', Tahoma, sans-serif",
    body: "'Prompt', 'Kanit', 'Segoe UI', Tahoma, sans-serif",
  },
  accent: {
    primary: "#af9c71",
    light: "#d4c59e",
    dark: "#7f6e4b",
    glow: "rgba(175, 156, 113, 0.55)",
  },
  palettes: {
    dark: {
      bg: "#363a55",
      bgSecondary: "#282b40",
      surface: "#3f4463",
      surfaceElevated: "#4b5175",
      text: "#ffffff",
      textMuted: "#d5d8e8",
      accentLight: "#dfd2b2",
      accentText: "#dfd2b2",
      border: "rgba(175, 156, 113, 0.32)",
      borderStrong: "rgba(175, 156, 113, 0.64)",
    },
    light: {
      bg: "#f7f6f2",
      bgSecondary: "#ece9e0",
      surface: "#ffffff",
      surfaceElevated: "#f2efe8",
      text: "#363a55",
      textMuted: "#5c6180",
      accentLight: "#363a55",
      accentText: "#7a673e",
      border: "rgba(175, 156, 113, 0.42)",
      borderStrong: "#af9c71",
    },
  },
  yarnBalls: {
    regularColors: ["#D9C5A3", "#8A9A7B", "#B5654A", "#2F4A5E"],
    goldColor: "#af9c71",
    goldBallCount: 8,
  },
  cabinet: {
    woodOuter: "#26293d",
    woodInner: "#363a55",
    brassLight: "#dfd2b2",
    brassMid: "#af9c71",
    brassDark: "#7b6b48",
    carpetBasePrimary: "#2b2f47",
    carpetBaseAccent: "#af9c71",
  },
};
