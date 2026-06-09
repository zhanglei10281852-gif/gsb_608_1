import type { Container, ContainerStatus, ContainerType } from "@/types";
import { YARD_CONFIG, CARRIER_CODES, OWNERS } from "./constants";

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateContainerId(): string {
  const code = randomItem(CARRIER_CODES);
  const digits = String(Math.floor(Math.random() * 10000000)).padStart(7, "0");
  return `${code}${digits}`;
}

function randomDate(start: Date, end: Date): string {
  const ts =
    start.getTime() + Math.random() * (end.getTime() - start.getTime());
  return new Date(ts).toISOString().split("T")[0];
}

export function generateMockData(): Container[] {
  const { columns, rows, maxTier, occupancyRate } = YARD_CONFIG;
  const totalSlots = columns * rows * maxTier;
  const containerCount = Math.floor(totalSlots * occupancyRate);

  const slots = new Set<string>();
  const containers: Container[] = [];

  const statuses: ContainerStatus[] = ["import", "export", "transit", "empty"];
  const types: ContainerType[] = ["20GP", "40GP", "40HQ"];

  const now = new Date();
  const pastMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const futureMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  for (let i = 0; i < containerCount; i++) {
    let col: number, row: number, tier: number;
    let key: string;
    let attempts = 0;

    do {
      col = Math.floor(Math.random() * columns);
      row = Math.floor(Math.random() * rows);
      tier = Math.floor(Math.random() * maxTier);
      key = `${col}-${row}-${tier}`;
      attempts++;
    } while (slots.has(key) && attempts < 100);

    if (slots.has(key)) continue;

    slots.add(key);

    for (let t = 0; t < tier; t++) {
      const belowKey = `${col}-${row}-${t}`;
      if (!slots.has(belowKey)) {
        slots.add(belowKey);
        containers.push({
          id: generateContainerId(),
          type: randomItem(types),
          status: randomItem(statuses),
          owner: randomItem(OWNERS),
          arrivalDate: randomDate(pastMonth, now),
          departureDate: randomDate(now, futureMonth),
          column: col,
          row: row,
          tier: t,
        });
      }
    }

    containers.push({
      id: generateContainerId(),
      type: randomItem(types),
      status: randomItem(statuses),
      owner: randomItem(OWNERS),
      arrivalDate: randomDate(pastMonth, now),
      departureDate: randomDate(now, futureMonth),
      column: col,
      row: row,
      tier: tier,
    });
  }

  return containers;
}
