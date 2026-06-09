<script setup lang="ts">
import { ref } from 'vue';
import { Search, Eye, Mountain, Compass, Flame } from 'lucide-vue-next';
import type { ViewPreset } from '@/three/YardScene';

const props = defineProps<{
  heatmapMode: boolean;
  activeView: ViewPreset | null;
}>();

const emit = defineEmits<{
  (e: 'view', preset: ViewPreset): void;
  (e: 'toggle-heatmap'): void;
  (e: 'search', term: string): void;
}>();

const searchTerm = ref('');

function submitSearch() {
  const v = searchTerm.value.trim().toUpperCase();
  if (v) emit('search', v);
}

void props;
</script>

<template>
  <div class="toolbar hud-panel hud-panel-corner">
    <div class="brand">
      <div class="brand-mark">
        <span class="mark-dot"></span>
        <span class="mark-dot dot-2"></span>
      </div>
      <div class="brand-text">
        <div class="brand-title title-orbitron">PORT YARD COMMAND</div>
        <div class="brand-sub">港口集装箱堆场 3D 指挥中心 v1.0</div>
      </div>
    </div>

    <div class="view-presets">
      <button
        :class="['preset-btn', { 'btn-active': activeView === 'top' }]"
        @click="emit('view', 'top')"
      >
        <Eye :size="12" />
        <span>俯视</span>
      </button>
      <button
        :class="['preset-btn', { 'btn-active': activeView === 'side' }]"
        @click="emit('view', 'side')"
      >
        <Mountain :size="12" />
        <span>侧视</span>
      </button>
      <button
        :class="['preset-btn', { 'btn-active': activeView === 'angle' }]"
        @click="emit('view', 'angle')"
      >
        <Compass :size="12" />
        <span>45° 鸟瞰</span>
      </button>
      <button
        :class="['preset-btn', 'heatmap-btn', { 'btn-active': heatmapMode }]"
        @click="emit('toggle-heatmap')"
      >
        <Flame :size="12" />
        <span>{{ heatmapMode ? '退出热力图' : '热力图' }}</span>
      </button>
    </div>

    <div class="search-box">
      <Search :size="14" class="search-icon" />
      <input
        v-model="searchTerm"
        placeholder="输入箱号 (如 COSC1234567)"
        @keydown.enter="submitSearch"
      />
      <button class="search-btn btn-primary" @click="submitSearch">定位</button>
    </div>
  </div>
</template>

<style scoped>
.toolbar {
  position: absolute;
  top: 16px;
  left: 16px;
  right: 16px;
  height: 60px;
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 0 18px;
  border-radius: 6px;
  z-index: 6;
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}
.brand-mark {
  position: relative;
  width: 24px;
  height: 24px;
  border: 1px solid var(--accent-cyan);
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(45deg);
}
.mark-dot {
  width: 6px;
  height: 6px;
  background: var(--accent-cyan);
  box-shadow: 0 0 10px var(--accent-cyan);
}
.mark-dot.dot-2 {
  position: absolute;
  background: var(--accent-orange);
  box-shadow: 0 0 8px var(--accent-orange);
  width: 4px;
  height: 4px;
  top: 2px;
  right: 2px;
}
.brand-text { line-height: 1.2; }
.brand-title {
  font-size: 16px;
  color: var(--accent-cyan);
}
.brand-sub {
  font-size: 10px;
  color: var(--text-dim);
  margin-top: 2px;
  letter-spacing: 1px;
}
.view-presets {
  display: flex;
  gap: 6px;
  margin-left: auto;
}
.preset-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
}
.heatmap-btn {
  border-color: var(--accent-orange);
  color: var(--accent-orange);
}
.heatmap-btn:hover {
  border-color: var(--accent-orange);
  background: rgba(255, 122, 26, 0.12);
  color: var(--accent-orange);
  box-shadow: 0 0 12px rgba(255, 122, 26, 0.4);
}
.search-box {
  display: flex;
  align-items: center;
  gap: 6px;
  position: relative;
}
.search-box input {
  width: 220px;
  padding-left: 28px;
}
.search-icon {
  position: absolute;
  left: 8px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-dim);
  pointer-events: none;
}
.search-btn {
  padding: 6px 12px;
}
</style>
