/**
 * Generates:
 * 1) src/data/data.sample.json — 500 realistic Thai fictional employee records
 * 2) public/sounds/*.wav — rich synthesized luxury offline audio files for Howler.js
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SAMPLE_RATE = 44100;

// -------------------- 1. SAMPLE DATA (500 Thai Employees) --------------------

const FIRST_NAMES = [
  "สมชาย", "สมหญิง", "กิตติศักดิ์", "นภัสสร", "ณัฐพล", "พรทิพย์", "ธนกร", "สุนิสา",
  "วรพจน์", "กัญญารัตน์", "ประเสริฐ", "วิภาวี", "อนุชา", "ปิยะนุช", "สุรชัย", "จันทร์เพ็ญ",
  "อภิชาติ", "รัตนาภรณ์", "ธีรพงษ์", "ศิริพร", "พิชัย", "ดวงใจ", "เอกชัย", "มาลี",
  "ชาญชัย", "นิภา", "วิชัย", "สุดารัตน์", "พงษ์ศักดิ์", "อรุณี", "มานพ", "วรรณา",
  "เกรียงไกร", "นงนุช", "ทรงพล", "กมลชนก", "วัชรพงษ์", "พิมพ์ชนก", "ปฏิภาณ", "ชุติมา",
  "ศราวุธ", "ภัทรวดี", "ธวัชชัย", "จริยา", "สิทธิชัย", "อัญชลี", "บุญมี", "เสาวลักษณ์",
  "ชัยวัฒน์", "เบญจมาศ", "ภูวดล", "ทิพวรรณ", "เจษฎา", "รุ่งทิวา", "นรินทร์", "ปวีณา",
  "พีรพล", "สุกัญญา", "เดชา", "ลัดดาวัลย์", "สุพจน์", "ขนิษฐา", "อดิศักดิ์", "มยุรี",
  "จิรวัฒน์", "กัลยา", "นิติพงษ์", "สาวิตรี", "บรรจง", "อรพินท์", "ศักดิ์ชัย", "สุวรรณา",
  "ภาณุพงศ์", "ณัฐธิดา", "วีระพงษ์", "ชลธิชา", "กฤตภาส", "ปราณี", "ตะวัน", "อริสรา",
];

const LAST_NAMES = [
  "ใจดี", "รักงาน", "ศรีสุวรรณ", "ทองคำ", "วงศ์สวัสดิ์", "มั่งมี", "สุขสันต์", "เจริญสุข",
  "บุญเรือง", "แสงทอง", "ไชยชนะ", "เพชรรัตน์", "พรมดี", "ทอฝัน", "ขอนแก่น", "บ้านไผ่",
  "รุ่งเรือง", "สว่างจิต", "กุลวงศ์", "อินทรีย์", "พงศ์ไพบูลย์", "รัตนโกสินทร์", "ศรีวิไล", "พิทักษ์",
  "สุวรรณภูมิ", "อุดมทรัพย์", "โชคดี", "แสนสุข", "สิงห์โต", "กิตติคุณ", "วรวิทย์", "อมรเทพ",
  "ธนทรัพย์", "นภาลัย", "จันทร์สว่าง", "ประดับเพชร", "มหาศาล", "ศรีมงคล", "เปี่ยมสุข", "เลิศล้ำ",
  "ปรีชาชาญ", "วิเศษกุล", "สมบูรณทรัพย์", "วัฒนากูล", "เกียรติไกร", "ไพบูลย์สุข", "สุทธิสาร", "นวลจันทร์",
  "เรืองรอง", "มั่นคง",
];

const DEPARTMENTS = [
  "ฝ่ายทอพรม Hand-Tufting",
  "ฝ่ายออกแบบและลายพรม",
  "ฝ่ายย้อมสีและเส้นด้าย",
  "ฝ่ายตกแต่งและตัดแต่งพรม",
  "ฝ่ายควบคุมคุณภาพ (QC)",
  "ฝ่ายวางแผนผลิตและคลังสินค้า",
  "ฝ่ายวิศวกรรมและซ่อมบำรุง",
  "ฝ่ายขายและการตลาด",
  "ฝ่ายทรัพยากรบุคคลและธุรการ",
  "ฝ่ายบัญชีและการเงิน",
];

function generateSampleData() {
  const list = [];
  for (let i = 0; i < 500; i++) {
    const idNum = String(i + 1).padStart(3, "0");
    const first = FIRST_NAMES[(i * 7 + Math.floor(i / 50) * 3) % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 11 + Math.floor(i / 25) * 5) % LAST_NAMES.length];
    const dept = DEPARTMENTS[i % DEPARTMENTS.length];
    list.push({
      id: `E${idNum}`,
      name: `${first} ${last}`,
      department: dept,
      present: true,
    });
  }

  const outPath = path.join(ROOT, "src", "data", "data.sample.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(list, null, 2) + "\n", "utf8");
  console.log(`Generated ${outPath} (${list.length} records)`);
}

// -------------------- 2. SYNTHESIZED WAV AUDIO FOR HOWLER --------------------

function writeWav(filePath, samples) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28); // Byte rate
  buffer.writeUInt16LE(2, 32); // Block align
  buffer.writeUInt16LE(16, 34); // Bits per sample
  buffer.write("data", 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  let peak = 0;
  for (let i = 0; i < numSamples; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
  }
  const scale = peak > 0.92 ? 0.92 / peak : 1;

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i] * scale));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
  console.log(`Generated ${path.relative(ROOT, filePath)} (${(numSamples / SAMPLE_RATE).toFixed(2)}s)`);
}

// Simple deterministic PRNG for audio synthesis noise textures (NOT used in lottery draw)
function makeNoise(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

function addBellNote(buf, startSec, freq, durSec, gain) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  for (let i = 0; i < len && start + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.012);
    const env = attack * Math.exp(-t * (2.6 / Math.max(0.4, durSec)));
    const sig =
      Math.sin(2 * Math.PI * freq * t) * 0.65 +
      Math.sin(2 * Math.PI * freq * 2.0 * t) * 0.22 * Math.exp(-t * 4) +
      Math.sin(2 * Math.PI * freq * 3.0 * t) * 0.1 * Math.exp(-t * 7) +
      Math.sin(2 * Math.PI * freq * 0.5 * t) * 0.14;
    buf[start + i] += sig * env * gain;
  }
}

function addBrassChord(buf, startSec, freqs, durSec, gain) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  for (let i = 0; i < len && start + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.06);
    const release = t > durSec - 0.35 ? Math.max(0, (durSec - t) / 0.35) : 1;
    const env = attack * release * Math.exp(-t * 0.45);
    let sum = 0;
    for (const f of freqs) {
      sum +=
        Math.sin(2 * Math.PI * f * t) * 0.55 +
        Math.sin(2 * Math.PI * f * 2 * t) * 0.25 +
        Math.sin(2 * Math.PI * f * 3 * t) * 0.12 +
        Math.sin(2 * Math.PI * f * 4 * t) * 0.05;
    }
    buf[start + i] += (sum / freqs.length) * env * gain;
  }
}

function generateDrumrollWav() {
  const dur = 8.0;
  const buf = new Float32Array(Math.floor(dur * SAMPLE_RATE));
  const rand = makeNoise(42);

  // Schedule snare roll hits accelerating smoothly from 11 Hz to 24 Hz
  let t = 0.04;
  let step = 0;
  while (t < dur - 0.1) {
    const progress = t / dur;
    const rate = 11 + progress * 13;
    const accent = step % 4 === 0 ? 1.18 : 0.85;
    const crescendo = 0.28 + 0.65 * Math.pow(progress, 1.15);
    const hitStart = Math.floor(t * SAMPLE_RATE);
    const hitLen = Math.floor(0.095 * SAMPLE_RATE);

    let lp = 0;
    for (let i = 0; i < hitLen && hitStart + i < buf.length; i++) {
      const ht = i / SAMPLE_RATE;
      const noise = rand();
      // Band-pass-like snare rattle
      lp = lp * 0.72 + noise * 0.28;
      const hp = noise - lp * 0.6;
      const body = Math.sin(2 * Math.PI * (185 - ht * 90) * ht) * Math.exp(-ht * 42);
      const snare = hp * Math.exp(-ht * 34);
      buf[hitStart + i] += (body * 0.45 + snare * 0.55) * accent * crescendo * 0.42;
    }
    t += 1 / rate;
    step++;
  }

  // Subtle low tympani swell + soft wind bed
  let windLP = 0;
  for (let i = 0; i < buf.length; i++) {
    const sec = i / SAMPLE_RATE;
    const p = sec / dur;
    windLP = windLP * 0.985 + rand() * 0.015;
    const swell = Math.sin(2 * Math.PI * (73.42 + p * 8) * sec) * 0.08 * p;
    buf[i] += windLP * (0.35 + 0.4 * p) + swell;
  }

  writeWav(path.join(ROOT, "public", "sounds", "drumroll.wav"), buf);
}

function generateTensionWav() {
  const dur = 2.0;
  const buf = new Float32Array(Math.floor(dur * SAMPLE_RATE));
  // Low velvet cello harmonic + golden shimmer
  addBrassChord(buf, 0.0, [130.81, 196.0, 293.66], 1.85, 0.35);
  addBellNote(buf, 0.15, 783.99, 1.5, 0.22);
  addBellNote(buf, 0.45, 1174.66, 1.35, 0.16);
  writeWav(path.join(ROOT, "public", "sounds", "tension.wav"), buf);
}

function generateSuctionWav() {
  const dur = 1.9;
  const buf = new Float32Array(Math.floor(dur * SAMPLE_RATE));
  const rand = makeNoise(99);

  // Rising air-tube whoosh + rising golden harp notes
  let lp = 0;
  for (let i = 0; i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const env = Math.sin(Math.PI * p) * 0.45;
    const alpha = 0.03 + p * 0.22;
    lp = lp * (1 - alpha) + rand() * alpha;
    const whistle = Math.sin(2 * Math.PI * (260 + p * p * 780) * t) * 0.12 * env;
    buf[i] += lp * env * 1.4 + whistle;
  }

  const sparkleFreqs = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
  sparkleFreqs.forEach((f, idx) => {
    addBellNote(buf, 0.25 + idx * 0.17, f, 0.85, 0.25);
  });

  writeWav(path.join(ROOT, "public", "sounds", "suction.wav"), buf);
}

function generateBallPopWav() {
  const dur = 0.55;
  const buf = new Float32Array(Math.floor(dur * SAMPLE_RATE));
  const rand = makeNoise(2027);

  let lp = 0;
  for (let i = 0; i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 14);
    lp = lp * 0.86 + rand() * 0.14;
    const sweep = Math.sin(2 * Math.PI * (190 + Math.exp(-t * 25) * 420) * t) * Math.exp(-t * 18);
    buf[i] += sweep * 0.55 + lp * env * 0.45;
  }
  addBellNote(buf, 0.04, 1046.5, 0.45, 0.28);

  writeWav(path.join(ROOT, "public", "sounds", "ball-pop.wav"), buf);
}

function generateCelebrateWav() {
  const dur = 3.2;
  const buf = new Float32Array(Math.floor(dur * SAMPLE_RATE));

  // Warm luxury Cmaj9 harp & brass celebration
  addBrassChord(buf, 0.0, [261.63, 329.63, 392.0, 523.25], 1.2, 0.45);
  addBrassChord(buf, 0.35, [293.66, 392.0, 493.88, 587.33], 1.0, 0.35);
  addBrassChord(buf, 0.65, [261.63, 329.63, 392.0, 493.88, 587.33], 2.4, 0.52);

  const arpeggio = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98];
  arpeggio.forEach((f, idx) => {
    addBellNote(buf, 0.05 + idx * 0.095, f, 1.6, 0.28);
  });

  writeWav(path.join(ROOT, "public", "sounds", "celebrate.wav"), buf);
}

function generateGrandFanfareWav() {
  const dur = 4.8;
  const buf = new Float32Array(Math.floor(dur * SAMPLE_RATE));

  // Majestic golden fanfare progression: G -> C -> F -> G -> Cmaj9
  addBrassChord(buf, 0.0, [196.0, 293.66, 392.0, 493.88], 0.55, 0.5);
  addBrassChord(buf, 0.42, [261.63, 329.63, 392.0, 523.25], 0.55, 0.52);
  addBrassChord(buf, 0.84, [174.61, 261.63, 349.23, 440.0, 523.25], 0.6, 0.5);
  addBrassChord(buf, 1.32, [196.0, 293.66, 392.0, 493.88, 587.33], 0.65, 0.55);
  addBrassChord(buf, 1.85, [130.81, 261.63, 329.63, 392.0, 493.88, 587.33, 783.99], 2.85, 0.65);

  const fanfareMelody = [
    [0.0, 392.0, 0.4],
    [0.42, 523.25, 0.4],
    [0.84, 659.25, 0.45],
    [1.32, 783.99, 0.5],
    [1.85, 1046.5, 2.5],
    [2.1, 1318.51, 2.2],
    [2.35, 1567.98, 2.0],
    [2.6, 2093.0, 1.8],
  ];
  for (const [t, f, d] of fanfareMelody) {
    addBellNote(buf, t, f, d, 0.34);
  }

  writeWav(path.join(ROOT, "public", "sounds", "grand-fanfare.wav"), buf);
}

generateSampleData();
generateDrumrollWav();
generateTensionWav();
generateSuctionWav();
generateBallPopWav();
generateCelebrateWav();
generateGrandFanfareWav();
