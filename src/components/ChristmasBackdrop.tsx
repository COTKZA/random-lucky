import { memo } from "react";
import type { BackgroundTheme } from "@/types/luckyDraw";

interface StarSpec {
  x: number;
  y: number;
  size: number;
  delay: string;
  duration: string;
  gold?: boolean;
}

interface BokehSpec {
  x: number;
  y: number;
  size: number;
  color: string;
  delay: string;
  duration: string;
}

interface CurtainStrandSpec {
  x: number;
  length: number;
  delay: string;
}

const NORDIC_STARS: readonly StarSpec[] = [
  { x: 6, y: 8, size: 2.2, delay: "0s", duration: "3.6s" },
  { x: 11, y: 15, size: 1.6, delay: "0.9s", duration: "4.2s" },
  { x: 16, y: 6, size: 2.6, delay: "1.4s", duration: "3.1s", gold: true },
  { x: 21, y: 21, size: 1.5, delay: "2.1s", duration: "4.6s" },
  { x: 25, y: 11, size: 2.0, delay: "0.4s", duration: "3.8s" },
  { x: 29, y: 28, size: 1.8, delay: "1.8s", duration: "4.4s" },
  { x: 33, y: 9, size: 2.4, delay: "2.6s", duration: "3.4s", gold: true },
  { x: 37, y: 18, size: 1.4, delay: "0.7s", duration: "4.9s" },
  { x: 41, y: 7, size: 2.0, delay: "1.2s", duration: "3.9s" },
  { x: 44, y: 24, size: 1.7, delay: "2.9s", duration: "4.1s" },
  { x: 48, y: 13, size: 2.5, delay: "0.3s", duration: "3.2s", gold: true },
  { x: 52, y: 5, size: 1.6, delay: "1.7s", duration: "4.5s" },
  { x: 55, y: 20, size: 2.1, delay: "2.4s", duration: "3.7s" },
  { x: 59, y: 11, size: 1.5, delay: "0.8s", duration: "4.3s" },
  { x: 63, y: 16, size: 2.3, delay: "1.5s", duration: "3.5s", gold: true },
  { x: 67, y: 7, size: 1.7, delay: "2.8s", duration: "4.0s" },
  { x: 71, y: 25, size: 2.0, delay: "0.5s", duration: "3.9s" },
  { x: 75, y: 9, size: 1.6, delay: "1.9s", duration: "4.7s" },
  { x: 84, y: 24, size: 2.2, delay: "1.1s", duration: "3.6s", gold: true },
  { x: 89, y: 13, size: 1.8, delay: "2.3s", duration: "4.2s" },
  { x: 93, y: 21, size: 2.4, delay: "0.6s", duration: "3.3s" },
  { x: 96, y: 8, size: 1.6, delay: "1.6s", duration: "4.5s" },
  { x: 8, y: 34, size: 1.8, delay: "2.2s", duration: "4.1s" },
  { x: 14, y: 42, size: 2.1, delay: "0.9s", duration: "3.7s", gold: true },
  { x: 20, y: 37, size: 1.4, delay: "1.3s", duration: "4.8s" },
  { x: 27, y: 46, size: 1.9, delay: "2.7s", duration: "3.8s" },
  { x: 35, y: 33, size: 1.5, delay: "0.2s", duration: "4.4s" },
  { x: 43, y: 39, size: 2.2, delay: "1.9s", duration: "3.5s" },
  { x: 57, y: 36, size: 1.6, delay: "0.7s", duration: "4.3s" },
  { x: 66, y: 42, size: 2.0, delay: "2.5s", duration: "3.9s", gold: true },
  { x: 74, y: 35, size: 1.5, delay: "1.4s", duration: "4.6s" },
  { x: 81, y: 44, size: 2.3, delay: "0.4s", duration: "3.4s" },
  { x: 88, y: 36, size: 1.7, delay: "2.0s", duration: "4.2s" },
  { x: 94, y: 43, size: 2.0, delay: "1.0s", duration: "3.8s", gold: true },
  { x: 18, y: 52, size: 1.5, delay: "2.1s", duration: "4.5s" },
  { x: 85, y: 53, size: 1.8, delay: "0.8s", duration: "4.0s" },
];

const HEADER_FAIRIES: readonly { cx: number; cy: number; warm: boolean; delay: string }[] = [
  { cx: 56, cy: 20, warm: true, delay: "0s" },
  { cx: 118, cy: 36, warm: false, delay: "0.5s" },
  { cx: 186, cy: 46, warm: true, delay: "1.0s" },
  { cx: 256, cy: 44, warm: true, delay: "1.5s" },
  { cx: 322, cy: 32, warm: false, delay: "0.3s" },
  { cx: 394, cy: 20, warm: true, delay: "0.8s" },
  { cx: 468, cy: 34, warm: true, delay: "1.3s" },
  { cx: 544, cy: 48, warm: false, delay: "0.4s" },
  { cx: 622, cy: 55, warm: true, delay: "1.1s" },
  { cx: 700, cy: 56, warm: true, delay: "1.7s" },
  { cx: 778, cy: 54, warm: false, delay: "0.6s" },
  { cx: 854, cy: 46, warm: true, delay: "1.2s" },
  { cx: 930, cy: 34, warm: true, delay: "0.2s" },
  { cx: 1006, cy: 21, warm: false, delay: "0.9s" },
  { cx: 1080, cy: 35, warm: true, delay: "1.4s" },
  { cx: 1152, cy: 46, warm: true, delay: "0.7s" },
  { cx: 1226, cy: 48, warm: false, delay: "1.6s" },
  { cx: 1300, cy: 38, warm: true, delay: "0.1s" },
  { cx: 1372, cy: 22, warm: true, delay: "1.1s" },
];

const GALA_STRANDS: readonly CurtainStrandSpec[] = [
  { x: 16, length: 42, delay: "0s" },
  { x: 22, length: 56, delay: "0.6s" },
  { x: 28, length: 48, delay: "1.2s" },
  { x: 34, length: 62, delay: "0.3s" },
  { x: 40, length: 50, delay: "0.9s" },
  { x: 46, length: 44, delay: "1.5s" },
  { x: 54, length: 46, delay: "0.4s" },
  { x: 60, length: 58, delay: "1.0s" },
  { x: 66, length: 64, delay: "0.2s" },
  { x: 72, length: 50, delay: "1.3s" },
  { x: 78, length: 56, delay: "0.7s" },
  { x: 84, length: 44, delay: "1.1s" },
];

const GALA_BOKEH: readonly BokehSpec[] = [
  { x: 17, y: 24, size: 74, color: "rgba(255, 226, 154, 0.22)", delay: "0s", duration: "8s" },
  { x: 25, y: 66, size: 96, color: "rgba(179, 38, 54, 0.24)", delay: "1.4s", duration: "10s" },
  { x: 32, y: 38, size: 52, color: "rgba(212, 195, 154, 0.20)", delay: "0.8s", duration: "7.5s" },
  { x: 68, y: 30, size: 84, color: "rgba(255, 226, 154, 0.20)", delay: "1.9s", duration: "9.5s" },
  { x: 76, y: 62, size: 108, color: "rgba(179, 38, 54, 0.22)", delay: "0.4s", duration: "11s" },
  { x: 83, y: 22, size: 58, color: "rgba(239, 230, 206, 0.22)", delay: "2.3s", duration: "8.5s" },
  { x: 21, y: 47, size: 42, color: "rgba(255, 226, 154, 0.25)", delay: "1.1s", duration: "7s" },
  { x: 79, y: 45, size: 46, color: "rgba(212, 195, 154, 0.24)", delay: "2.8s", duration: "8.2s" },
  { x: 39, y: 18, size: 64, color: "rgba(212, 195, 154, 0.16)", delay: "0.6s", duration: "9s" },
  { x: 61, y: 19, size: 68, color: "rgba(255, 226, 154, 0.16)", delay: "1.7s", duration: "9.8s" },
  { x: 14, y: 78, size: 70, color: "rgba(212, 195, 154, 0.18)", delay: "2.1s", duration: "8.6s" },
  { x: 86, y: 76, size: 74, color: "rgba(255, 226, 154, 0.18)", delay: "0.9s", duration: "9.2s" },
];

function NordicAuroraBackdrop() {
  return (
    <>
      {/* Deep Nordic Winter Night Sky Base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 62%, rgba(62, 68, 102, 0.72) 0%, rgba(30, 41, 72, 0.92) 48%, #091020 100%)",
        }}
      />

      {/* Aurora Borealis Ribbons (GPU transform + opacity only) */}
      <div className="christmas-backdrop-anim animate-aurora-a absolute -inset-x-[12%] -top-[6%] h-[58vh] opacity-80">
        <svg
          viewBox="0 0 1440 520"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id="auroraRibbonMain" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1E5945" stopOpacity="0" />
              <stop offset="22%" stopColor="#2A7359" stopOpacity="0.46" />
              <stop offset="50%" stopColor="#52D1B8" stopOpacity="0.34" />
              <stop offset="76%" stopColor="#D4C39A" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#2A7359" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="auroraRibbonGold" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#D4C39A" stopOpacity="0" />
              <stop offset="32%" stopColor="#8FE3CE" stopOpacity="0.24" />
              <stop offset="58%" stopColor="#EFE6CE" stopOpacity="0.28" />
              <stop offset="85%" stopColor="#2A7359" stopOpacity="0.20" />
              <stop offset="100%" stopColor="#2A7359" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M-60,290 C220,120 460,340 760,185 C1030,50 1240,260 1510,130 L1510,320 C1230,410 1010,200 740,320 C470,440 210,240 -60,390 Z"
            fill="url(#auroraRibbonMain)"
          />
          <path
            d="M-40,190 C260,310 540,95 850,235 C1110,350 1300,145 1500,210 L1500,295 C1280,230 1090,420 820,310 C530,195 250,380 -40,265 Z"
            fill="url(#auroraRibbonGold)"
          />
        </svg>
      </div>

      <div className="christmas-backdrop-anim animate-aurora-b absolute -inset-x-[8%] top-[4%] h-[44vh] opacity-65">
        <svg
          viewBox="0 0 1440 400"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id="auroraRibbonHigh" x1="10%" y1="0%" x2="90%" y2="0%">
              <stop offset="0%" stopColor="#2A7359" stopOpacity="0" />
              <stop offset="30%" stopColor="#46B89A" stopOpacity="0.28" />
              <stop offset="62%" stopColor="#B39F71" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#1E5945" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0,185 C310,60 580,240 900,115 C1150,25 1320,175 1440,110 L1440,220 C1300,275 1130,135 880,215 C560,315 290,150 0,260 Z"
            fill="url(#auroraRibbonHigh)"
          />
        </svg>
      </div>

      {/* Twinkling Starfield + Subtle Shooting Star */}
      <div className="absolute inset-0">
        {NORDIC_STARS.map((star, idx) => (
          <span
            key={idx}
            className="christmas-backdrop-anim animate-star-twinkle absolute rounded-full"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.gold ? "#FFE29A" : "#F0F5FB",
              boxShadow: star.gold
                ? "0 0 8px rgba(255, 226, 154, 0.85)"
                : "0 0 6px rgba(240, 245, 251, 0.7)",
              animationDelay: star.delay,
              animationDuration: star.duration,
            }}
          />
        ))}
        <div
          className="christmas-backdrop-anim animate-shooting-star absolute top-[11%] left-[18%] h-[2px] w-28 rounded-full"
          style={{
            background:
              "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,226,154,0.85) 85%, #FFFFFF 100%)",
          }}
        />
      </div>

      {/* Glowing Golden Moon (clear of top-left and top-right HUD cards) */}
      <div className="absolute top-[12%] right-[19%] hidden h-28 w-28 items-center justify-center sm:flex">
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(255, 226, 154, 0.34) 0%, rgba(212, 195, 154, 0.12) 48%, rgba(212, 195, 154, 0) 74%)",
          }}
        />
        <div
          className="relative h-12 w-12 rounded-full"
          style={{
            background:
              "radial-gradient(circle at 35% 35%, #FFFDF5 0%, #FFE8AF 55%, #D4C39A 100%)",
            boxShadow: "0 0 28px rgba(255, 226, 154, 0.55)",
          }}
        />
      </div>

      {/* Easter Egg: Santa Sleigh & 4 Reindeer Flying Across Upper Sky */}
      <div className="christmas-backdrop-anim animate-santa-sleigh absolute top-[14%] left-0 w-72 sm:w-80">
        <svg
          viewBox="0 0 360 72"
          fill="none"
          className="h-auto w-full drop-shadow-[0_0_10px_rgba(255,226,154,0.45)]"
        >
          <defs>
            <linearGradient id="sleighTrail" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#FFE29A" stopOpacity="0" />
              <stop offset="100%" stopColor="#FFE29A" stopOpacity="0.6" />
            </linearGradient>
          </defs>
          {/* Golden Stardust Trail */}
          <path
            d="M4,54 Q44,44 82,48"
            stroke="url(#sleighTrail)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="3 5"
          />
          <circle cx="34" cy="48" r="1.6" fill="#FFE29A" fillOpacity="0.7" />
          <circle cx="54" cy="44" r="1.4" fill="#FFF" fillOpacity="0.65" />
          <circle cx="68" cy="51" r="1.8" fill="#FFE29A" fillOpacity="0.8" />

          {/* Sleigh & Santa Silhouette */}
          <g fill="#12182B" stroke="#D4C39A" strokeOpacity="0.45" strokeWidth="0.8">
            <path d="M76,55 L126,55 C132,55 136,51 138,47 L134,47 C132,50 129,51 124,51 L80,51 Z" />
            <path d="M84,51 L84,35 C84,31 89,30 93,34 L102,42 L120,42 C124,42 127,38 128,35 L131,37 C129,44 126,51 118,51 Z" />
            {/* Gift sack + Santa hat */}
            <circle cx="96" cy="34" r="6" />
            <circle cx="108" cy="33" r="5" />
            <path d="M104,28 L109,21 L114,27 Z" />
            <circle cx="109" cy="20" r="1.8" fill="#FFE29A" stroke="none" />
          </g>

          {/* Reins */}
          <path
            d="M128,39 Q158,34 185,33 Q220,33 255,31 Q290,30 322,28"
            stroke="#D4C39A"
            strokeOpacity="0.55"
            strokeWidth="0.9"
          />

          {/* 4 Prancing Reindeer */}
          {[
            { x: 174, y: 24, lead: false },
            { x: 214, y: 22, lead: false },
            { x: 254, y: 21, lead: false },
            { x: 296, y: 19, lead: true },
          ].map((deer, idx) => (
            <g
              key={idx}
              transform={`translate(${deer.x}, ${deer.y})`}
              fill="#12182B"
              stroke="#D4C39A"
              strokeOpacity="0.4"
              strokeWidth="0.65"
            >
              {/* Body */}
              <ellipse cx="14" cy="14" rx="9" ry="4.2" />
              {/* Neck & Head */}
              <path d="M20,12 L25,5 L30,7 L27,11 L22,14 Z" />
              {/* Antlers */}
              <path
                d="M24,5 L22,0 M24,3 L27,1 M26,5 L28,0"
                stroke="#D4C39A"
                strokeOpacity="0.65"
                strokeWidth="0.9"
                fill="none"
              />
              {/* Prancing Legs */}
              <path
                d="M8,17 L3,23 M11,17 L9,24 M19,16 L24,22 M21,16 L28,20"
                stroke="#12182B"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Rudolph Glowing Red Nose */}
              {deer.lead ? (
                <circle
                  cx="30.5"
                  cy="7.5"
                  r="2.1"
                  fill="#FF4D5E"
                  stroke="none"
                />
              ) : null}
            </g>
          ))}
        </svg>
      </div>

      {/* Top Warm Fairy Light Garland & Subtle Corner Baubles */}
      <div className="absolute inset-x-0 top-0 h-28 sm:h-32">
        <svg
          viewBox="0 0 1440 130"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <path
            d="M-10,6 Q180,68 380,18 Q560,72 720,56 Q880,72 1060,18 Q1260,68 1450,6"
            fill="none"
            stroke="#7E6E49"
            strokeOpacity="0.65"
            strokeWidth="1.6"
          />
          {HEADER_FAIRIES.map((bulb, idx) => (
            <g
              key={idx}
              className="christmas-backdrop-anim animate-fairy-pulse"
              style={{ animationDelay: bulb.delay }}
            >
              <circle
                cx={bulb.cx}
                cy={bulb.cy}
                r="8"
                fill={bulb.warm ? "#FFE29A" : "#D63447"}
                fillOpacity="0.22"
              />
              <circle
                cx={bulb.cx}
                cy={bulb.cy}
                r="3.2"
                fill={bulb.warm ? "#FFF2C2" : "#FF6B7B"}
              />
            </g>
          ))}
        </svg>

        {/* Left & Right Delicate Hanging Ornaments (kept clear of center and HUD) */}
        <div className="christmas-backdrop-anim animate-ornament-sway absolute top-2 left-[31%] hidden opacity-80 lg:block">
          <svg width="26" height="64" viewBox="0 0 26 64">
            <line x1="13" y1="0" x2="13" y2="38" stroke="#D4C39A" strokeWidth="1" strokeOpacity="0.7" />
            <rect x="10" y="36" width="6" height="4" rx="1" fill="#D4C39A" />
            <circle cx="13" cy="50" r="10" fill="#B32636" stroke="#D4C39A" strokeWidth="1.2" />
            <circle cx="10" cy="47" r="2.6" fill="#FFFFFF" fillOpacity="0.35" />
          </svg>
        </div>
        <div
          className="christmas-backdrop-anim animate-ornament-sway absolute top-2 right-[30%] hidden opacity-80 lg:block"
          style={{ animationDelay: "1.3s" }}
        >
          <svg width="26" height="72" viewBox="0 0 26 72">
            <line x1="13" y1="0" x2="13" y2="46" stroke="#D4C39A" strokeWidth="1" strokeOpacity="0.7" />
            <rect x="10" y="44" width="6" height="4" rx="1" fill="#D4C39A" />
            <circle cx="13" cy="58" r="10" fill="#B39F71" stroke="#EFE6CE" strokeWidth="1.2" />
            <circle cx="10" cy="55" r="2.6" fill="#FFFFFF" fillOpacity="0.4" />
          </svg>
        </div>
      </div>

      {/* Layered Snowy Mountain, Pine Forest & Christmas Village Horizon */}
      <div className="absolute inset-x-0 bottom-0 h-[35vh] min-h-[200px] max-h-[370px]">
        <svg
          viewBox="0 0 1440 360"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id="farMountainGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#35466C" stopOpacity="0.78" />
              <stop offset="100%" stopColor="#17223B" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="midHillGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1E2C4B" />
              <stop offset="100%" stopColor="#10182C" />
            </linearGradient>
            <linearGradient id="frontSnowValley" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#263352" />
              <stop offset="45%" stopColor="#182038" />
              <stop offset="100%" stopColor="#0E1426" />
            </linearGradient>
          </defs>

          {/* Far Snowy Mountain Peaks */}
          <path
            d="M0,255 L140,145 L280,225 L430,130 L590,230 L740,165 L910,220 L1060,122 L1230,210 L1355,148 L1440,205 L1440,360 L0,360 Z"
            fill="url(#farMountainGrad)"
          />
          {/* Subtle Moonlit Snow Ridges */}
          <path
            d="M140,145 L182,179 L154,183 L140,170 L122,182 Z M430,130 L476,166 L444,169 L430,156 L408,167 Z M1060,122 L1108,160 L1076,162 L1060,148 L1035,160 Z"
            fill="#DCE8FA"
            fillOpacity="0.22"
          />

          {/* Mid-Ground Snow Hills & Distant Church Spire */}
          <path
            d="M0,265 Q190,210 390,262 Q580,305 760,266 Q960,222 1170,256 Q1320,278 1440,242 L1440,360 L0,360 Z"
            fill="url(#midHillGrad)"
          />
          {/* Distant Village Spire on Left Ridge */}
          <g fill="#121A2F">
            <rect x="292" y="218" width="22" height="38" />
            <polygon points="288,218 303,180 318,218" />
            <rect x="274" y="234" width="22" height="24" />
            <polygon points="271,234 285,222 299,234" />
            <rect x="299" y="226" width="8" height="11" rx="4" fill="#FFE29A" fillOpacity="0.88" />
          </g>

          {/* Pine Tree Silhouettes Along Left & Right Slopes */}
          <g fill="#0E1629">
            {[
              { x: 34, y: 274, s: 1.05 },
              { x: 66, y: 266, s: 1.25 },
              { x: 102, y: 276, s: 0.9 },
              { x: 245, y: 262, s: 0.88 },
              { x: 336, y: 266, s: 0.95 },
              { x: 374, y: 274, s: 0.78 },
              { x: 1072, y: 268, s: 0.84 },
              { x: 1110, y: 260, s: 1.02 },
              { x: 1296, y: 262, s: 1.15 },
              { x: 1344, y: 254, s: 1.3 },
              { x: 1392, y: 264, s: 1.05 },
            ].map((tree, idx) => (
              <g key={idx} transform={`translate(${tree.x}, ${tree.y}) scale(${tree.s})`}>
                <polygon points="0,-46 -15,-18 -6,-18 -19,4 -8,4 -22,26 22,26 8,4 19,4 6,-18 15,-18" />
              </g>
            ))}
          </g>

          {/* Foreground Snowy Valley Base */}
          <path
            d="M0,295 Q240,262 500,308 Q720,332 950,306 Q1200,266 1440,292 L1440,360 L0,360 Z"
            fill="url(#frontSnowValley)"
          />
          <path
            d="M0,295 Q240,262 500,308 Q720,332 950,306 Q1200,266 1440,292 L1440,302 Q1200,276 950,315 Q720,340 500,316 Q240,272 0,304 Z"
            fill="#E8F1FD"
            fillOpacity="0.22"
          />

          {/* Warm Illuminated Christmas Cottages Flanking the Stage */}
          {/* Left Village Cluster */}
          <g transform="translate(115, 250)">
            {/* Cottage 1 */}
            <rect x="44" y="6" width="10" height="18" fill="#131B30" />
            <rect x="0" y="24" width="64" height="38" rx="2" fill="#141C32" />
            <polygon points="-6,26 32,0 70,26" fill="#1B2742" />
            <path d="M-6,26 L32,0 L70,26 L63,29 L32,8 L1,29 Z" fill="#EBF3FE" fillOpacity="0.78" />
            <rect x="11" y="34" width="12" height="12" rx="1" fill="#FFE29A" />
            <rect x="29" y="34" width="12" height="12" rx="1" fill="#FFE29A" />
            <rect x="47" y="38" width="9" height="24" rx="1" fill="#D4A656" />
          </g>
          <g transform="translate(194, 264)">
            {/* Cottage 2 */}
            <rect x="0" y="18" width="52" height="32" rx="2" fill="#121A2E" />
            <polygon points="-5,20 26,0 57,20" fill="#19243E" />
            <path d="M-5,20 L26,0 L57,20 L51,23 L26,7 L1,23 Z" fill="#EBF3FE" fillOpacity="0.72" />
            <rect x="9" y="27" width="11" height="10" rx="1" fill="#FFE29A" />
            <rect x="31" y="27" width="11" height="10" rx="1" fill="#FFE29A" />
          </g>

          {/* Right Village Cluster */}
          <g transform="translate(1158, 258)">
            {/* Cottage 3 */}
            <rect x="8" y="4" width="9" height="16" fill="#131B30" />
            <rect x="0" y="20" width="56" height="34" rx="2" fill="#141C32" />
            <polygon points="-5,22 28,0 61,22" fill="#1B2742" />
            <path d="M-5,22 L28,0 L61,22 L55,25 L28,7 L1,25 Z" fill="#EBF3FE" fillOpacity="0.75" />
            <rect x="10" y="29" width="11" height="11" rx="1" fill="#FFE29A" />
            <rect x="34" y="29" width="11" height="11" rx="1" fill="#FFE29A" />
          </g>
          <g transform="translate(1224, 246)">
            {/* Cottage 4 */}
            <rect x="0" y="24" width="66" height="40" rx="2" fill="#121A2E" />
            <polygon points="-6,26 33,0 72,26" fill="#19243E" />
            <path d="M-6,26 L33,0 L72,26 L65,29 L33,8 L1,29 Z" fill="#EBF3FE" fillOpacity="0.8" />
            <rect x="12" y="34" width="12" height="12" rx="1" fill="#FFE29A" />
            <rect x="30" y="34" width="12" height="12" rx="1" fill="#FFE29A" />
            <rect x="48" y="39" width="9" height="25" rx="1" fill="#D4A656" />
          </g>
        </svg>
      </div>
    </>
  );
}

function RoyalGalaBackdrop() {
  return (
    <>
      {/* Velvet Gala Room Base + Champagne Center Spotlight */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 48%, rgba(239, 230, 206, 0.16) 0%, rgba(54, 58, 85, 0.55) 36%, rgba(44, 15, 29, 0.92) 74%, #0E0E1A 100%)",
        }}
      />

      {/* Vertical Fairy Light Curtain Behind Stage */}
      <div className="absolute inset-x-0 top-0 h-[66vh]">
        {GALA_STRANDS.map((strand, idx) => (
          <div
            key={idx}
            className="christmas-backdrop-anim animate-fairy-pulse absolute top-0 w-px"
            style={{
              left: `${strand.x}%`,
              height: `${strand.length}%`,
              background:
                "linear-gradient(180deg, rgba(255, 226, 154, 0.45) 0%, rgba(212, 195, 154, 0.18) 70%, rgba(212, 195, 154, 0) 100%)",
              animationDelay: strand.delay,
            }}
          >
            <span className="absolute top-[32%] -left-[2.5px] h-1.5 w-1.5 rounded-full bg-[#FFE29A] shadow-[0_0_8px_#FFE29A]" />
            <span className="absolute top-[64%] -left-[2.5px] h-1.5 w-1.5 rounded-full bg-[#EFE6CE] shadow-[0_0_8px_#FFE29A]" />
            <span className="absolute bottom-0 -left-[3px] h-2 w-2 rounded-full bg-[#FFE29A] shadow-[0_0_12px_#FFE29A]" />
          </div>
        ))}
      </div>

      {/* Floating Golden & Cranberry Bokeh Orbs */}
      <div className="absolute inset-0">
        {GALA_BOKEH.map((orb, idx) => (
          <div
            key={idx}
            className="christmas-backdrop-anim animate-bokeh-float absolute rounded-full"
            style={{
              left: `${orb.x}%`,
              top: `${orb.y}%`,
              width: `${orb.size}px`,
              height: `${orb.size}px`,
              background: `radial-gradient(circle, ${orb.color} 0%, rgba(0, 0, 0, 0) 72%)`,
              animationDelay: orb.delay,
              animationDuration: orb.duration,
            }}
          />
        ))}
      </div>

      {/* Left Velvet Curtain Drape */}
      <svg
        viewBox="0 0 220 900"
        preserveAspectRatio="none"
        className="absolute inset-y-0 left-0 h-full w-[13vw] min-w-[70px] max-w-[190px] opacity-95"
      >
        <defs>
          <linearGradient id="curtainLeft" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#380811" />
            <stop offset="48%" stopColor="#6D1323" />
            <stop offset="82%" stopColor="#8F1D32" />
            <stop offset="100%" stopColor="#480A15" />
          </linearGradient>
        </defs>
        <path
          d="M0,0 L215,0 C175,180 140,360 112,510 C142,640 172,770 198,900 L0,900 Z"
          fill="url(#curtainLeft)"
        />
        <path
          d="M42,0 C34,200 58,390 88,510 C64,650 56,780 68,900"
          fill="none"
          stroke="#2E050D"
          strokeOpacity="0.5"
          strokeWidth="12"
        />
        {/* Gold Braided Tieback */}
        <path
          d="M0,492 Q66,528 118,506"
          fill="none"
          stroke="#D4C39A"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <circle cx="118" cy="518" r="7" fill="#EFE6CE" />
      </svg>

      {/* Right Velvet Curtain Drape */}
      <svg
        viewBox="0 0 220 900"
        preserveAspectRatio="none"
        className="absolute inset-y-0 right-0 h-full w-[13vw] min-w-[70px] max-w-[190px] opacity-95"
      >
        <defs>
          <linearGradient id="curtainRight" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#380811" />
            <stop offset="48%" stopColor="#6D1323" />
            <stop offset="82%" stopColor="#8F1D32" />
            <stop offset="100%" stopColor="#480A15" />
          </linearGradient>
        </defs>
        <path
          d="M220,0 L5,0 C45,180 80,360 108,510 C78,640 48,770 22,900 L220,900 Z"
          fill="url(#curtainRight)"
        />
        <path
          d="M178,0 C186,200 162,390 132,510 C156,650 164,780 152,900"
          fill="none"
          stroke="#2E050D"
          strokeOpacity="0.5"
          strokeWidth="12"
        />
        {/* Gold Braided Tieback */}
        <path
          d="M220,492 Q154,528 102,506"
          fill="none"
          stroke="#D4C39A"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <circle cx="102" cy="518" r="7" fill="#EFE6CE" />
      </svg>
    </>
  );
}

function WinterMinimalBackdrop() {
  return (
    <>
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 14% 18%, rgba(239, 230, 206, 0.16) 0%, rgba(239, 230, 206, 0) 24%), radial-gradient(circle at 86% 22%, rgba(212, 195, 154, 0.17) 0%, rgba(212, 195, 154, 0) 28%), radial-gradient(circle at 22% 78%, rgba(179, 38, 54, 0.15) 0%, rgba(179, 38, 54, 0) 32%), radial-gradient(circle at 80% 74%, rgba(179, 38, 54, 0.12) 0%, rgba(179, 38, 54, 0) 30%), radial-gradient(circle at 50% 10%, rgba(200, 222, 255, 0.1) 0%, rgba(200, 222, 255, 0) 38%), radial-gradient(ellipse at 50% 28%, #3E4466 0%, #2B3049 50%, #131726 100%)",
        }}
      />
      {/* Static gentle star accents for low-GPU projectors */}
      <div className="absolute inset-0 opacity-65">
        {NORDIC_STARS.slice(0, 18).map((star, idx) => (
          <span
            key={idx}
            className="absolute rounded-full"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.gold ? "#FFE29A" : "#F0F5FB",
              opacity: 0.55,
            }}
          />
        ))}
      </div>
    </>
  );
}

export const ChristmasBackdrop = memo(function ChristmasBackdrop({
  theme,
}: {
  theme: BackgroundTheme;
}) {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {theme === "royal-gala" ? (
        <RoyalGalaBackdrop />
      ) : theme === "winter-minimal" ? (
        <WinterMinimalBackdrop />
      ) : (
        <NordicAuroraBackdrop />
      )}
    </div>
  );
});
