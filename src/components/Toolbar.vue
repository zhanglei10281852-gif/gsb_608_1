<template>
  <div class="toolbar">
    <div class="toolbar-left">
      <div class="toolbar-brand">
        <div class="brand-icon">⬡</div>
        <div>
          <div class="brand-title">集装箱堆场</div>
          <div class="brand-sub">3D 可视化调度系统</div>
        </div>
      </div>
    </div>

    <div class="toolbar-center">
      <div class="search-box">
        <Search class="search-icon" :size="16" />
        <input
          v-model="searchInput"
          type="text"
          placeholder="输入箱号搜索..."
          class="search-input"
          @keyup.enter="onSearch"
        />
        <button v-if="searchInput" class="search-clear" @click="clearSearch">
          <X :size="14" />
        </button>
      </div>

      <div class="toolbar-divider" />

      <div class="preset-buttons">
        <button
          v-for="(preset, key) in viewPresets"
          :key="key"
          class="preset-btn"
          :class="{ active: activePreset === key }"
          @click="setPreset(key)"
        >
          {{ preset.name }}
        </button>
      </div>

      <div class="toolbar-divider" />

      <button
        class="heatmap-btn"
        :class="{ active: store.isHeatmapMode }"
        @click="store.toggleHeatmap()"
      >
        <Flame :size="16" />
        <span>热力图</span>
      </button>
    </div>

    <div class="toolbar-right">
      <button
        class="dispatch-btn"
        :disabled="!canDispatch"
        @click="$emit('dispatch')"
      >
        <Truck :size="16" />
        <span>出箱调度</span>
      </button>

      <button
        class="stats-btn"
        :class="{ active: store.showStats }"
        @click="store.toggleStats()"
      >
        <BarChart3 :size="16" />
        <span>统计</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Search, X, Flame, Truck, BarChart3 } from 'lucide-vue-next'
import { useYardStore } from '@/stores/yardStore'
import { VIEW_PRESETS } from '@/utils/constants'

const store = useYardStore()
const viewPresets = VIEW_PRESETS
const searchInput = ref('')
const activePreset = ref('bird')

const canDispatch = computed(() => {
  return store.selectedContainer && !store.craneState.isAnimating
})

function onSearch() {
  if (searchInput.value.trim()) {
    store.searchQuery = searchInput.value.trim()
  }
}

function clearSearch() {
  searchInput.value = ''
  store.searchQuery = ''
  store.searchResult = null
}

function setPreset(key: string) {
  activePreset.value = key
  emit('viewPreset', key)
}

const emit = defineEmits<{
  viewPreset: [preset: string]
  dispatch: []
}>()
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  padding: 0 20px;
  background: rgba(10, 22, 40, 0.95);
  border-bottom: 1px solid rgba(0, 229, 255, 0.15);
  backdrop-filter: blur(12px);
  z-index: 50;
}

.toolbar-left {
  display: flex;
  align-items: center;
}

.toolbar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-icon {
  font-size: 24px;
  color: #00E5FF;
  filter: drop-shadow(0 0 6px rgba(0, 229, 255, 0.5));
}

.brand-title {
  font-family: 'Rajdhani', sans-serif;
  font-size: 18px;
  font-weight: 700;
  color: #fff;
  letter-spacing: 1px;
}

.brand-sub {
  font-size: 10px;
  color: rgba(0, 229, 255, 0.6);
  letter-spacing: 2px;
  text-transform: uppercase;
}

.toolbar-center {
  display: flex;
  align-items: center;
  gap: 12px;
}

.search-box {
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(0, 229, 255, 0.2);
  border-radius: 8px;
  padding: 0 12px;
  height: 34px;
  transition: all 0.2s;
}

.search-box:focus-within {
  border-color: rgba(0, 229, 255, 0.5);
  box-shadow: 0 0 12px rgba(0, 229, 255, 0.15);
}

.search-icon {
  color: rgba(0, 229, 255, 0.5);
  margin-right: 8px;
}

.search-input {
  background: transparent;
  border: none;
  outline: none;
  color: #fff;
  font-size: 13px;
  width: 160px;
  font-family: 'Rajdhani', monospace;
}

.search-input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.search-clear {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  padding: 2px;
  display: flex;
  align-items: center;
}

.search-clear:hover {
  color: #00E5FF;
}

.toolbar-divider {
  width: 1px;
  height: 24px;
  background: rgba(0, 229, 255, 0.15);
}

.preset-buttons {
  display: flex;
  gap: 4px;
}

.preset-btn {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.6);
  padding: 4px 12px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  font-family: 'Noto Sans SC', sans-serif;
}

.preset-btn:hover {
  background: rgba(0, 229, 255, 0.1);
  border-color: rgba(0, 229, 255, 0.3);
  color: #00E5FF;
}

.preset-btn.active {
  background: rgba(0, 229, 255, 0.15);
  border-color: rgba(0, 229, 255, 0.4);
  color: #00E5FF;
  box-shadow: 0 0 8px rgba(0, 229, 255, 0.2);
}

.heatmap-btn,
.dispatch-btn,
.stats-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.6);
  padding: 6px 14px;
  border-radius: 8px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  font-family: 'Noto Sans SC', sans-serif;
}

.heatmap-btn:hover,
.stats-btn:hover {
  background: rgba(0, 229, 255, 0.1);
  border-color: rgba(0, 229, 255, 0.3);
  color: #00E5FF;
}

.heatmap-btn.active,
.stats-btn.active {
  background: rgba(0, 229, 255, 0.15);
  border-color: rgba(0, 229, 255, 0.4);
  color: #00E5FF;
}

.dispatch-btn {
  background: rgba(0, 229, 255, 0.1);
  border-color: rgba(0, 229, 255, 0.3);
  color: #00E5FF;
}

.dispatch-btn:hover:not(:disabled) {
  background: rgba(0, 229, 255, 0.2);
  box-shadow: 0 0 12px rgba(0, 229, 255, 0.3);
}

.dispatch-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
