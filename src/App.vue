<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import { YardScene } from './three/YardScene';
import { useContainerData } from './composables/useContainerData';
import type { Container } from './types';
import Toolbar from './components/Toolbar.vue';
import HoverTooltip from './components/HoverTooltip.vue';
import ContainerDetails from './components/ContainerDetails.vue';
import StatsPanel from './components/StatsPanel.vue';
import { Package, ChevronRight, ChevronLeft, Loader2 } from 'lucide-vue-next';

const sceneContainer = ref<HTMLDivElement>();
const rightPanelCollapsed = ref(false);
const activeTab = ref<'details' | 'stats'>('details');

let yardScene: YardScene | null = null;

const {
  containers,
  selectedContainer,
  flipCount,
  stats,
  initData,
  selectContainer,
  removeContainer
} = useContainerData();

const heatmapMode = ref(false);
const isAnimating = ref(false);
const hoverInfo = ref<{ container: Container | null; x: number; y: number }>({
  container: null, x: 0, y: 0
});
const searchMessage = ref('');

function handleHover(info: { container: Container | null; screenX: number; screenY: number } | null) {
  if (info) {
    hoverInfo.value = { container: info.container, x: info.screenX, y: info.screenY };
  } else {
    hoverInfo.value = { container: null, x: 0, y: 0 };
  }
}

function handleClick(container: Container | null) {
  selectContainer(container);
  if (container) {
    activeTab.value = 'details';
  }
}

function handleSetView(view: 'top' | 'side' | 'iso') {
  yardScene?.setViewPreset(view);
  if (view === 'top' && heatmapMode.value) {
  }
}

function handleToggleHeatmap() {
  heatmapMode.value = !heatmapMode.value;
  yardScene?.setHeatmapMode(heatmapMode.value);
  if (heatmapMode.value) {
    yardScene?.setViewPreset('top');
  }
}

function handleSearch(query: string) {
  const container = yardScene?.getContainerByNo(query);
  if (container) {
    yardScene?.flyToContainer(container.id);
    selectContainer(container);
    activeTab.value = 'details';
    searchMessage.value = '';
  } else {
    searchMessage.value = `未找到箱号包含 "${query}" 的集装箱`;
    setTimeout(() => { searchMessage.value = ''; }, 3000);
  }
}

function handleRefresh() {
  if (isAnimating.value) return;
  initData();
  nextTick(() => {
    yardScene?.loadContainers(containers.value);
    selectContainer(null);
    heatmapMode.value = false;
    yardScene?.setHeatmapMode(false);
    flipCount.value = 0;
  });
}

async function handleDispatch() {
  if (!selectedContainer.value || isAnimating.value || !yardScene) return;
  isAnimating.value = true;
  try {
    const flips = await yardScene.performDispatch(selectedContainer.value);
    flipCount.value += flips;
    removeContainer(selectedContainer.value);
    yardScene.refreshGrid();
    selectContainer(null);
  } finally {
    isAnimating.value = false;
  }
}

onMounted(() => {
  initData();
  nextTick(() => {
    if (sceneContainer.value) {
      yardScene = new YardScene(sceneContainer.value);
      yardScene.onHover = handleHover;
      yardScene.onClick = handleClick;
      yardScene.loadContainers(containers.value);
    }
  });
});

onUnmounted(() => {
  yardScene?.dispose();
});
</script>

<template>
  <div class="w-screen h-screen bg-slate-900 overflow-hidden relative">
    <div ref="sceneContainer" class="absolute inset-0"></div>

    <Toolbar
      :heatmap-mode="heatmapMode"
      :is-animating="isAnimating"
      @set-view="handleSetView"
      @toggle-heatmap="handleToggleHeatmap"
      @search="handleSearch"
      @refresh="handleRefresh"
    />

    <Transition name="fade">
      <div
        v-if="searchMessage"
        class="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 bg-red-500/90 text-white text-sm rounded-lg shadow-lg"
      >
        {{ searchMessage }}
      </div>
    </Transition>

    <div
      v-if="flipCount > 0 || isAnimating"
      class="absolute top-16 right-4 z-20 px-4 py-3 rounded-lg shadow-xl border border-orange-500/30"
      style="background: rgba(15, 23, 42, 0.9); backdrop-filter: blur(8px);"
    >
      <div class="flex items-center gap-3">
        <Loader2 v-if="isAnimating" class="w-5 h-5 text-orange-400 animate-spin" />
        <div v-else class="w-5 h-5 rounded-full bg-orange-500 flex items-center justify-center text-white text-xs font-bold">
          {{ flipCount }}
        </div>
        <div>
          <div class="text-xs text-slate-400">累计翻箱次数</div>
          <div v-if="isAnimating" class="text-sm text-orange-400 font-medium">作业进行中...</div>
        </div>
      </div>
    </div>

    <Transition name="slide">
      <div
        class="absolute top-0 right-0 h-full z-10 flex"
        :style="{ width: rightPanelCollapsed ? '40px' : '360px' }"
      >
        <button
          @click="rightPanelCollapsed = !rightPanelCollapsed"
          class="w-10 h-12 self-center -ml-0 z-20 rounded-l-lg border border-r-0 border-slate-600 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          style="background: rgba(15, 23, 42, 0.9); backdrop-filter: blur(8px);"
        >
          <ChevronRight v-if="rightPanelCollapsed" class="w-5 h-5" />
          <ChevronLeft v-else class="w-5 h-5" />
        </button>

        <div
          v-show="!rightPanelCollapsed"
          class="w-[350px] h-full border-l border-slate-700/50 flex flex-col"
          style="background: rgba(15, 23, 42, 0.9); backdrop-filter: blur(12px);"
        >
          <div class="flex border-b border-slate-700/50">
            <button
              @click="activeTab = 'details'"
              :class="[
                'flex-1 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2',
                activeTab === 'details' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-slate-200'
              ]"
            >
              <Package class="w-4 h-4" />
              箱信息
            </button>
            <button
              @click="activeTab = 'stats'"
              :class="[
                'flex-1 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2',
                activeTab === 'stats' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-slate-200'
              ]"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 3v18h18" />
                <path d="M18 17V9" />
                <path d="M13 17V5" />
                <path d="M8 17v-3" />
              </svg>
              统计
            </button>
          </div>

          <div class="flex-1 overflow-hidden">
            <ContainerDetails
              v-show="activeTab === 'details'"
              :container="selectedContainer"
              :is-animating="isAnimating"
              @dispatch="handleDispatch"
              class="h-full"
            />
            <StatsPanel
              v-show="activeTab === 'stats'"
              :stats="stats"
              class="h-full"
            />
          </div>
        </div>
      </div>
    </Transition>

    <HoverTooltip
      :container="hoverInfo.container"
      :x="hoverInfo.x"
      :y="hoverInfo.y"
    />

    <div
      v-if="heatmapMode"
      class="absolute bottom-6 left-6 z-20 px-4 py-3 rounded-lg shadow-xl border border-slate-700/50"
      style="background: rgba(15, 23, 42, 0.9); backdrop-filter: blur(8px);"
    >
      <div class="text-xs text-slate-400 mb-2 font-medium">堆存高度图例</div>
      <div class="flex items-center gap-1">
        <div class="w-7 h-4 rounded-sm" style="background: #ffffff"></div>
        <div class="w-7 h-4 rounded-sm" style="background: #fef3c7"></div>
        <div class="w-7 h-4 rounded-sm" style="background: #fbbf24"></div>
        <div class="w-7 h-4 rounded-sm" style="background: #f97316"></div>
        <div class="w-7 h-4 rounded-sm" style="background: #dc2626"></div>
        <div class="w-7 h-4 rounded-sm" style="background: #7f1d1d"></div>
      </div>
      <div class="flex justify-between text-[10px] text-slate-500 mt-1">
        <span>0层</span>
        <span>5层满堆</span>
      </div>
    </div>

    <div class="absolute bottom-4 right-6 z-10 text-xs text-slate-600 text-right pointer-events-none">
      <div>鼠标左键旋转 · 滚轮缩放 · 右键平移</div>
      <div class="mt-1 flex gap-3 justify-end">
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-blue-500"></span>进口</span>
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-red-500"></span>出口</span>
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-yellow-500"></span>中转</span>
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-gray-500"></span>空箱</span>
      </div>
    </div>
  </div>
</template>

<style>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-enter-active,
.slide-leave-active {
  transition: transform 0.3s ease;
}
.slide-enter-from,
.slide-leave-to {
  transform: translateX(100%);
}
</style>
