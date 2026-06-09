import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type { Container, ContainerStatus } from "@/types/yard";
import { YARD } from "@/types/yard";
import { generateMockContainers } from "@/utils/mockData";

export const useYardStore = defineStore("yard", () => {
  const containers = ref<Container[]>(generateMockContainers());
  const selectedId = ref<string | null>(null);
  const heatmapMode = ref(false);
  const relocationCount = ref(0);
  const lastOperationLog = ref<string[]>([]);

  const totalCapacity = YARD.cols * YARD.rows * YARD.tiers;
  const totalCount = computed(() => containers.value.length);
  const occupancy = computed(() => totalCount.value / totalCapacity);

  const statusCount = computed(() => {
    const m: Record<ContainerStatus, number> = {
      import: 0,
      export: 0,
      transit: 0,
      empty: 0,
    };
    for (const c of containers.value) m[c.status]++;
    return m;
  });

  const columnOccupancy = computed(() => {
    const arr: number[] = Array(YARD.cols).fill(0);
    for (const c of containers.value) arr[c.col]++;
    return arr.map((v) => v / (YARD.rows * YARD.tiers));
  });

  const slotHeightMap = computed(() => {
    const m: number[][] = Array.from({ length: YARD.cols }, () =>
      Array(YARD.rows).fill(0),
    );
    for (const c of containers.value) {
      m[c.col][c.row] = Math.max(m[c.col][c.row], c.tier + 1);
    }
    return m;
  });

  const averageStackHeight = computed(() => {
    let sum = 0;
    let count = 0;
    for (const row of slotHeightMap.value) {
      for (const h of row) {
        if (h > 0) {
          sum += h;
          count++;
        }
      }
    }
    return count > 0 ? sum / count : 0;
  });

  const upcomingDepartures = computed(() => {
    const now = Date.now();
    const limit = now + 3 * 86400000;
    return containers.value
      .filter((c) => {
        const t = new Date(c.departureDate).getTime();
        return t >= now && t <= limit;
      })
      .sort(
        (a, b) =>
          new Date(a.departureDate).getTime() -
          new Date(b.departureDate).getTime(),
      );
  });

  const selectedContainer = computed(() =>
    selectedId.value
      ? (containers.value.find((c) => c.id === selectedId.value) ?? null)
      : null,
  );

  function findById(id: string): Container | undefined {
    return containers.value.find((c) => c.id === id);
  }

  function getContainersAt(col: number, row: number): Container[] {
    return containers.value
      .filter((c) => c.col === col && c.row === row)
      .sort((a, b) => a.tier - b.tier);
  }

  function getContainersAbove(target: Container): Container[] {
    return containers.value
      .filter(
        (c) =>
          c.col === target.col && c.row === target.row && c.tier > target.tier,
      )
      .sort((a, b) => b.tier - a.tier); // 自上而下
  }

  function findNearestEmptySlot(
    col: number,
    row: number,
    excludeColRow: { col: number; row: number },
  ): { col: number; row: number; tier: number } | null {
    let best: { col: number; row: number; tier: number; dist: number } | null =
      null;
    for (let c = 0; c < YARD.cols; c++) {
      for (let r = 0; r < YARD.rows; r++) {
        if (c === excludeColRow.col && r === excludeColRow.row) continue;
        const h = slotHeightMap.value[c][r];
        if (h >= YARD.tiers) continue;
        const dist = Math.abs(c - col) + Math.abs(r - row);
        if (!best || dist < best.dist) {
          best = { col: c, row: r, tier: h, dist };
        }
      }
    }
    return best ? { col: best.col, row: best.row, tier: best.tier } : null;
  }

  function moveContainer(
    id: string,
    target: { col: number; row: number; tier: number },
  ): void {
    const c = findById(id);
    if (!c) return;
    c.col = target.col;
    c.row = target.row;
    c.tier = target.tier;
  }

  function removeContainer(id: string): void {
    const idx = containers.value.findIndex((c) => c.id === id);
    if (idx >= 0) containers.value.splice(idx, 1);
  }

  function addOperationLog(msg: string): void {
    lastOperationLog.value.unshift(
      `[${new Date().toLocaleTimeString()}] ${msg}`,
    );
    if (lastOperationLog.value.length > 30) lastOperationLog.value.pop();
  }

  function resetRelocationCount(): void {
    relocationCount.value = 0;
  }

  function incrementRelocation(): void {
    relocationCount.value++;
  }

  return {
    containers,
    selectedId,
    selectedContainer,
    heatmapMode,
    relocationCount,
    lastOperationLog,
    totalCapacity,
    totalCount,
    occupancy,
    statusCount,
    columnOccupancy,
    slotHeightMap,
    averageStackHeight,
    upcomingDepartures,
    findById,
    getContainersAt,
    getContainersAbove,
    findNearestEmptySlot,
    moveContainer,
    removeContainer,
    addOperationLog,
    resetRelocationCount,
    incrementRelocation,
  };
});
