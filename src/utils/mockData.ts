import type { Container, ContainerStatus, ContainerType, YardStatistics } from '../types';
import { YARD_COLS, YARD_ROWS, YARD_TIERS, TOTAL_CAPACITY, OWNER_PREFIXES, STATUS_LABELS } from './constants';

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateContainerNo(): string {
  const prefix = OWNER_PREFIXES[randomInt(0, OWNER_PREFIXES.length - 1)];
  const suffix = String(randomInt(1000000, 9999999));
  return prefix.substring(0, 4).toUpperCase().padEnd(4, 'U') + suffix;
}

function generateRandomDate(startDays: number, endDays: number): Date {
  const now = new Date();
  const days = randomInt(startDays, endDays);
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  return date;
}

export function generateMockContainers(count: number = 300): Container[] {
  const containers: Container[] = [];
  const occupied = new Set<string>();
  const statuses: ContainerStatus[] = ['import', 'export', 'transit', 'empty'];
  const types: ContainerType[] = ['20GP', '40GP', '40HQ'];
  const owners = ['中远海运', '马士基', '长荣海运', '地中海航运', '达飞海运', '赫伯罗特', '东方海外', '阳明海运'];

  let attempts = 0;
  while (containers.length < count && attempts < count * 10) {
    attempts++;
    const col = randomInt(0, YARD_COLS - 1);
    const row = randomInt(0, YARD_ROWS - 1);
    const tier = randomInt(0, YARD_TIERS - 1);
    const key = `${col}-${row}-${tier}`;

    let canPlace = true;
    if (tier > 0) {
      for (let t = 0; t < tier; t++) {
        if (!occupied.has(`${col}-${row}-${t}`)) {
          canPlace = false;
          break;
        }
      }
    }

    if (canPlace && !occupied.has(key)) {
      occupied.add(key);
      const status = statuses[randomInt(0, 3)];
      const type = types[randomInt(0, 2)];
      const owner = owners[randomInt(0, owners.length - 1)];
      const arrivalDate = generateRandomDate(-30, -1);
      const etaDeparture = generateRandomDate(1, 15);

      containers.push({
        id: `container-${containers.length}`,
        containerNo: generateContainerNo(),
        type,
        status,
        owner,
        arrivalDate,
        etaDeparture,
        position: { col, row, tier }
      });
    }
  }

  return containers;
}

export function buildYardGrid(containers: Container[]): (Container | null)[][][] {
  const grid: (Container | null)[][][] = [];
  for (let c = 0; c < YARD_COLS; c++) {
    grid[c] = [];
    for (let r = 0; r < YARD_ROWS; r++) {
      grid[c][r] = [];
      for (let t = 0; t < YARD_TIERS; t++) {
        grid[c][r][t] = null;
      }
    }
  }
  containers.forEach(c => {
    const { col, row, tier } = c.position;
    grid[col][row][tier] = c;
  });
  return grid;
}

export function calculateStatistics(containers: Container[]): YardStatistics {
  const now = new Date();
  const threeDaysLater = new Date(now);
  threeDaysLater.setDate(threeDaysLater.getDate() + 3);

  const statusCounts: Record<ContainerStatus, number> = {
    import: 0,
    export: 0,
    transit: 0,
    empty: 0
  };

  const columnCounts = new Array(YARD_COLS).fill(0);
  const departingSoon: Container[] = [];

  containers.forEach(c => {
    statusCounts[c.status]++;
    columnCounts[c.position.col]++;
    if (c.etaDeparture <= threeDaysLater) {
      departingSoon.push(c);
    }
  });

  const totalContainers = containers.length;
  const occupancyRate = totalContainers / TOTAL_CAPACITY;

  const heightSum = containers.reduce((sum, c) => sum + c.position.tier + 1, 0);
  const averageHeight = totalContainers > 0 ? heightSum / (YARD_COLS * YARD_ROWS) : 0;

  const columnOccupancy = columnCounts.map(count => count / (YARD_ROWS * YARD_TIERS));

  departingSoon.sort((a, b) => a.etaDeparture.getTime() - b.etaDeparture.getTime());

  return {
    totalContainers,
    totalCapacity: TOTAL_CAPACITY,
    occupancyRate,
    averageHeight,
    statusCounts,
    columnOccupancy,
    departingSoon
  };
}

export function getContainersToMove(
  grid: (Container | null)[][][],
  col: number,
  row: number,
  targetTier: number
): Container[] {
  const toMove: Container[] = [];
  for (let t = YARD_TIERS - 1; t > targetTier; t--) {
    const c = grid[col][row][t];
    if (c) {
      toMove.push(c);
    }
  }
  return toMove;
}

export function findEmptySlot(
  grid: (Container | null)[][][],
  excludeCol: number,
  excludeRow: number
): { col: number; row: number; tier: number } | null {
  for (let c = 0; c < YARD_COLS; c++) {
    for (let r = 0; r < YARD_ROWS; r++) {
      if (c === excludeCol && r === excludeRow) continue;
      for (let t = 0; t < YARD_TIERS; t++) {
        let canPlace = true;
        if (t > 0) {
          for (let below = 0; below < t; below++) {
            if (!grid[c][r][below]) {
              canPlace = false;
              break;
            }
          }
        }
        if (canPlace && !grid[c][r][t]) {
          return { col: c, row: r, tier: t };
        }
      }
    }
  }
  return null;
}

export function getStackHeight(grid: (Container | null)[][][], col: number, row: number): number {
  for (let t = YARD_TIERS - 1; t >= 0; t--) {
    if (grid[col][row][t]) return t + 1;
  }
  return 0;
}
