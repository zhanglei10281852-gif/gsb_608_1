<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from 'vue';
import { YardScene } from '@/three/YardScene';
import type { ViewPreset } from '@/three/YardScene';
import { executeOutbound } from '@/three/operations';
import { useYardStore } from '@/stores/yardStore';
import type { Container } from '@/types/yard';
import TopToolbar from '@/components/TopToolbar.vue';
import StatsPanel from '@/components/StatsPanel.vue';
import DetailPanel from '@/components/DetailPanel.vue';
import HoverTooltip from '@/components/HoverTooltip.vue';
import OperationLog from '@/components/OperationLog.vue';
import LegendBox from '@/components/LegendBox.vue';

const store = useYardStore();
const sceneContainer = ref<HTMLDivElement | null>(null);
let scene: YardScene | null = null;

const hoveredContainer = ref<Container | null>(null);
const hoverPos = ref({ x: 0, y: 0 });
const activeView = ref<ViewPreset | null>('angle');
const busy = ref(false);
const searchError = ref('');

const heatmapMode = computed(() => store.heatmapMode);

onMounted(() => {
  if (!sceneContainer.value) return;
  scene = new YardScene(sceneContainer.value, {
    onHover: (id, x, y) => {
      hoverPos.value = { x, y };
      hoveredContainer.value = id ? store.findById(id) ?? null : null;
    },
    onClick: (id) => {
      if (busy.value) return;
      store.selectedId = id;
      scene?.setSelected(id);
    },
  });
  scene.loadContainers(store.containers);
  store.addOperationLog(`堆场初始化完成，共加载 ${store.containers.length} 个集装箱`);
});

onBeforeUnmount(() => {
  scene?.dispose();
  scene = null;
});

function handleView(preset: ViewPreset) {
  if (!scene) return;
  if (store.heatmapMode) {
    store.heatmapMode = false;
    scene.setHeatmapMode(false, store.slotHeightMap);
  }
  activeView.value = preset;
  scene.applyView(preset);
}

function handleToggleHeatmap() {
  if (!scene) return;
  store.heatmapMode = !store.heatmapMode;
  scene.setHeatmapMode(store.heatmapMode, store.slotHeightMap);
  if (store.heatmapMode) {
    activeView.value = 'top';
    scene.applyView('top');
    store.addOperationLog('已切换到热力图视角');
  } else {
    activeView.value = 'angle';
    scene.applyView('angle');
    store.addOperationLog('已退出热力图');
  }
}

async function handleSearch(term: string) {
  if (!scene) return;
  const c = store.containers.find((x) => x.id === term);
  if (!c) {
    searchError.value = '未找到对应箱号';
    store.addOperationLog(`搜索失败：未找到 ${term}`);
    setTimeout(() => (searchError.value = ''), 2400);
    return;
  }
  searchError.value = '';
  store.selectedId = c.id;
  scene.setSelected(c.id);
  activeView.value = null;
  store.addOperationLog(`搜索定位 ${c.id}，相机飞行中...`);
  await scene.flyToContainer(c.id);
  await scene.flashContainer(c.id, 6);
  store.addOperationLog(`定位完成 ${c.id}`);
}

function handleLocate(id: string) {
  void handleSearch(id);
}

async function handleOutbound() {
  if (!scene || !store.selectedId || busy.value) return;
  const id = store.selectedId;
  busy.value = true;
  store.resetRelocationCount();
  try {
    await executeOutbound(scene, store, id, {
      onLog: (msg) => store.addOperationLog(msg),
    });
    store.selectedId = null;
    scene.setSelected(null);
  } finally {
    busy.value = false;
  }
}

function handleCloseDetail() {
  if (!scene) return;
  store.selectedId = null;
  scene.setSelected(null);
}
</script>

<template>
  <div class="home-page">
    <div ref="sceneContainer" class="three-canvas"></div>

    <TopToolbar
      :heatmap-mode="heatmapMode"
      :active-view="activeView"
      @view="handleView"
      @toggle-heatmap="handleToggleHeatmap"
      @search="handleSearch"
    />

    <StatsPanel @locate="handleLocate" />

    <DetailPanel
      :busy="busy"
      :relocations="store.relocationCount"
      @outbound="handleOutbound"
      @close="handleCloseDetail"
    />

    <HoverTooltip
      :container="hoveredContainer"
      :x="hoverPos.x"
      :y="hoverPos.y"
    />

    <OperationLog />
    <LegendBox />

    <div v-if="searchError" class="error-toast">{{ searchError }}</div>
    <div v-if="busy" class="busy-toast">
      <span class="busy-spinner"></span>
      调度执行中，请稍候...
    </div>
  </div>
</template>

<style scoped>
.home-page {
  position: fixed;
  inset: 0;
  overflow: hidden;
}
.three-canvas {
  position: absolute;
  inset: 0;
}
.error-toast {
  position: absolute;
  top: 92px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(230, 57, 70, 0.92);
  color: #fff;
  padding: 8px 18px;
  border-radius: 4px;
  font-size: 12px;
  z-index: 20;
  letter-spacing: 1px;
  box-shadow: 0 0 18px rgba(230, 57, 70, 0.6);
}
.busy-toast {
  position: absolute;
  top: 92px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(11, 22, 40, 0.95);
  border: 1px solid var(--accent-cyan);
  color: var(--accent-cyan);
  padding: 8px 18px;
  border-radius: 4px;
  font-size: 12px;
  z-index: 20;
  letter-spacing: 1px;
  box-shadow: 0 0 18px rgba(56, 224, 255, 0.4);
}
.busy-spinner {
  width: 12px;
  height: 12px;
  border: 2px solid rgba(56, 224, 255, 0.3);
  border-top-color: var(--accent-cyan);
  border-radius: 50%;
  animation: spin 0.9s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
