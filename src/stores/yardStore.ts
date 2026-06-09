import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type { Container, ContainerStatus, CraneState, Stats } from "@/types";
import { generateMockData } from "@/utils/mockData";
import { YARD_CONFIG } from "@/utils/constants";

export const useYardStore = defineStore("yard", () => {
  const containers = ref<Container[]>(generateMockData());
  const selectedContainer = ref<Container | null>(null);
  const hoveredContainer = ref<Container | null>(null);
  const searchQuery = ref("");
  const searchResult = ref<Container | null>(null);
  const isHeatmapMode = ref(false);
  const craneState = ref<CraneState>({
    isAnimating: false,
    relocationCount: 0,
    currentStep: "",
    targetContainerId: null,
  });
  const showStats = ref(false);
  const showDetail = ref(false);

  const containerMap = computed(() => {
    const map = new Map<string, Container>();
    for (const c of containers.value) {
      map.set(`${c.column}-${c.row}-${c.tier}`, c);
    }
    return map;
  });

  const stats = computed<Stats>(() => {
    const total = containers.value.length;
    const capacity =
      YARD_CONFIG.columns * YARD_CONFIG.rows * YARD_CONFIG.maxTier;
    const statusCounts: Record<ContainerStatus, number> = {
      import: 0,
      export: 0,
      transit: 0,
      empty: 0,
    };
    const columnOccupancy: number[] = new Array(YARD_CONFIG.columns).fill(0);
    let totalHeight = 0;

    for (const c of containers.value) {
      statusCounts[c.status]++;
      columnOccupancy[c.column]++;
      totalHeight += c.tier + 1;
    }

    const avgHeight = total > 0 ? totalHeight / total : 0;

    const now = new Date();
    const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const departingSoon = containers.value.filter((c) => {
      const dep = new Date(c.departureDate);
      return dep <= threeDaysLater && dep >= now;
    });

    return {
      totalContainers: total,
      totalCapacity: capacity,
      occupancyRate: total / capacity,
      statusCounts,
      columnOccupancy,
      averageHeight: avgHeight,
      departingSoon,
    };
  });

  function getContainerAt(
    col: number,
    row: number,
    tier: number,
  ): Container | undefined {
    return containerMap.value.get(`${col}-${row}-${tier}`);
  }

  function getContainersAbove(
    col: number,
    row: number,
    tier: number,
  ): Container[] {
    const above: Container[] = [];
    for (let t = tier + 1; t < YARD_CONFIG.maxTier; t++) {
      const c = getContainerAt(col, row, t);
      if (c) above.push(c);
      else break;
    }
    return above;
  }

  function findEmptySlot(): {
    column: number;
    row: number;
    tier: number;
  } | null {
    for (let t = 0; t < YARD_CONFIG.maxTier; t++) {
      for (let r = 0; r < YARD_CONFIG.rows; r++) {
        for (let c = 0; c < YARD_CONFIG.columns; c++) {
          if (!getContainerAt(c, r, t)) {
            const below = t > 0 ? getContainerAt(c, r, t - 1) : true;
            if (below) return { column: c, row: r, tier: t };
          }
        }
      }
    }
    return null;
  }

  function removeContainer(id: string) {
    const idx = containers.value.findIndex((c) => c.id === id);
    if (idx !== -1) containers.value.splice(idx, 1);
  }

  function updateContainerPosition(
    id: string,
    column: number,
    row: number,
    tier: number,
  ) {
    const c = containers.value.find((c) => c.id === id);
    if (c) {
      c.column = column;
      c.row = row;
      c.tier = tier;
    }
  }

  function searchContainer(query: string): Container | null {
    const q = query.trim().toUpperCase();
    if (!q) return null;
    return containers.value.find((c) => c.id.toUpperCase().includes(q)) || null;
  }

  function selectContainer(container: Container | null) {
    selectedContainer.value = container;
    showDetail.value = !!container;
  }

  function setHoveredContainer(container: Container | null) {
    hoveredContainer.value = container;
  }

  function toggleHeatmap() {
    isHeatmapMode.value = !isHeatmapMode.value;
  }

  function toggleStats() {
    showStats.value = !showStats.value;
  }

  return {
    containers,
    selectedContainer,
    hoveredContainer,
    searchQuery,
    searchResult,
    isHeatmapMode,
    craneState,
    showStats,
    showDetail,
    containerMap,
    stats,
    getContainerAt,
    getContainersAbove,
    findEmptySlot,
    removeContainer,
    updateContainerPosition,
    searchContainer,
    selectContainer,
    setHoveredContainer,
    toggleHeatmap,
    toggleStats,
  };
});
