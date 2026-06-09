import type { Container, ContainerStatus, ContainerType } from "@/types/yard";
import { YARD } from "@/types/yard";

const PREFIXES = [
  "COSC",
  "MAEU",
  "TCLU",
  "OOCL",
  "YMLU",
  "EMCU",
  "MSCU",
  "CMAU",
  "HMMU",
  "ZIMU",
];
const OWNERS = [
  "远洋国际物流",
  "中海集运",
  "马士基亚太",
  "长荣海运",
  "ONE 海运",
  "现代商船",
  "地中海航运",
  "达飞轮船",
  "东方海外",
  "以星航运",
];
const TYPES: ContainerType[] = ["20GP", "40GP", "40HQ"];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomContainerId(used: Set<string>): string {
  while (true) {
    const prefix = pick(PREFIXES);
    let digits = "";
    for (let i = 0; i < 7; i++) digits += randInt(0, 9);
    const id = `${prefix}${digits}`;
    if (!used.has(id)) {
      used.add(id);
      return id;
    }
  }
}

function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function pickStatus(): ContainerStatus {
  const r = Math.random();
  if (r < 0.35) return "import";
  if (r < 0.7) return "export";
  if (r < 0.9) return "transit";
  return "empty";
}

export function generateMockContainers(): Container[] {
  const totalSlots = YARD.cols * YARD.rows;
  const targetCount = Math.round(totalSlots * YARD.tiers * 0.6); // ~600
  const used = new Set<string>();
  const containers: Container[] = [];

  // tier counter for each (col,row)
  const heights: number[][] = Array.from({ length: YARD.cols }, () =>
    Array(YARD.rows).fill(0),
  );

  // Generate occupancy: for each column-row, randomly decide a max height (0..5),
  // shaping a varied skyline; then add containers stacked from tier 0.
  // Adjust until we reach roughly targetCount.
  const today = new Date();

  const slots: Array<[number, number]> = [];
  for (let c = 0; c < YARD.cols; c++) {
    for (let r = 0; r < YARD.rows; r++) slots.push([c, r]);
  }

  // First pass: assign each slot a random target height with probability matching ~60%
  const slotHeights: number[][] = Array.from({ length: YARD.cols }, () =>
    Array(YARD.rows).fill(0),
  );
  for (const [c, r] of slots) {
    const p = Math.random();
    // 25% empty, 20% h1, 20% h2, 15% h3, 12% h4, 8% h5  -> avg ~ 1.95 -> total ~390
    let h = 0;
    if (p < 0.05) h = 0;
    else if (p < 0.15) h = 1;
    else if (p < 0.35) h = 2;
    else if (p < 0.6) h = 3;
    else if (p < 0.85) h = 4;
    else h = 5;
    slotHeights[c][r] = h;
  }

  // tweak total
  let total = slotHeights.flat().reduce((a, b) => a + b, 0);
  while (total < targetCount) {
    const c = randInt(0, YARD.cols - 1);
    const r = randInt(0, YARD.rows - 1);
    if (slotHeights[c][r] < YARD.tiers) {
      slotHeights[c][r]++;
      total++;
    }
  }
  while (total > targetCount) {
    const c = randInt(0, YARD.cols - 1);
    const r = randInt(0, YARD.rows - 1);
    if (slotHeights[c][r] > 0) {
      slotHeights[c][r]--;
      total--;
    }
  }

  for (let c = 0; c < YARD.cols; c++) {
    for (let r = 0; r < YARD.rows; r++) {
      const h = slotHeights[c][r];
      for (let t = 0; t < h; t++) {
        const arrival = new Date(today.getTime() - randInt(0, 30) * 86400000);
        const departure = new Date(
          today.getTime() + randInt(-5, 15) * 86400000,
        );
        containers.push({
          id: randomContainerId(used),
          type: pick(TYPES),
          status: pickStatus(),
          owner: pick(OWNERS),
          arrivalDate: formatDate(arrival),
          departureDate: formatDate(departure),
          col: c,
          row: r,
          tier: t,
        });
        heights[c][r] = t + 1;
      }
    }
  }

  return containers;
}
