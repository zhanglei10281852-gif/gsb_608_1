<template>
  <div ref="containerRef" class="yard-scene-container">
    <canvas ref="canvasRef" class="yard-canvas" />
    <div
      v-if="tooltipVisible && tooltipData"
      class="tooltip"
      :style="{
        left: tooltipPosition.x + 'px',
        top: tooltipPosition.y + 'px',
      }"
    >
      <div class="tooltip-id">{{ tooltipData.id }}</div>
      <div class="tooltip-info">
        <span
          class="tooltip-badge"
          :style="{ backgroundColor: statusCssColors[tooltipData.status] }"
        >
          {{ statusLabels[tooltipData.status] }}
        </span>
        <span class="tooltip-owner">{{ tooltipData.owner }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useYardStore } from '@/stores/yardStore'
import { useThreeScene } from '@/composables/useThreeScene'
import { useInteraction } from '@/composables/useInteraction'
import { useAnimation } from '@/composables/useAnimation'
import { STATUS_LABELS, STATUS_CSS_COLORS, VIEW_PRESETS } from '@/utils/constants'

const store = useYardStore()
const canvasRef = ref<HTMLCanvasElement | null>(null)
const containerRef = ref<HTMLDivElement | null>(null)
const statusLabels = STATUS_LABELS
const statusCssColors = STATUS_CSS_COLORS

const sceneApi = useThreeScene(canvasRef)
const { tooltipVisible, tooltipData, tooltipPosition, bindEvents, unbindEvents } = useInteraction(canvasRef, sceneApi)
const animation = useAnimation(sceneApi)

function handleSearch(query: string) {
  const result = store.searchContainer(query)
  store.searchResult = result
  if (result) {
    animation.flyToContainer(result).then(() => {
      sceneApi.flashContainer(result.id)
    })
  }
}

function handleViewPreset(preset: string) {
  const p = VIEW_PRESETS[preset]
  if (p) {
    animation.flyToPosition(p.position, p.target)
  }
}

function handleDispatch() {
  if (!store.selectedContainer) return
  if (store.craneState.isAnimating) return

  const container = store.selectedContainer
  const above = store.getContainersAbove(container.column, container.row, container.tier)

  animation.animateCraneSequence(
    container,
    above,
    (relocated, col, row, tier) => {
      store.updateContainerPosition(relocated.id, col, row, tier)
      sceneApi.moveContainerMesh(relocated.id, col, row, tier)
    },
    (containerId) => {
      store.removeContainer(containerId)
      sceneApi.removeContainerMesh(containerId)
      if (store.selectedContainer?.id === containerId) {
        store.selectContainer(null)
      }
    }
  )
}

watch(() => store.isHeatmapMode, (val) => {
  sceneApi.updateHeatmapMode(val)
})

watch(() => store.searchQuery, (val) => {
  if (val.length >= 4) {
    handleSearch(val)
  }
})

onMounted(() => {
  setTimeout(() => {
    bindEvents()
  }, 500)
})

onUnmounted(() => {
  unbindEvents()
  animation.stopTweenLoop()
})

defineExpose({
  handleViewPreset,
  handleDispatch,
  handleSearch,
})
</script>

<style scoped>
.yard-scene-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.yard-canvas {
  width: 100%;
  height: 100%;
  display: block;
}

.tooltip {
  position: absolute;
  pointer-events: none;
  background: rgba(10, 22, 40, 0.92);
  border: 1px solid rgba(0, 229, 255, 0.4);
  border-radius: 8px;
  padding: 8px 12px;
  backdrop-filter: blur(8px);
  z-index: 100;
  transform: translate(-50%, -100%);
  min-width: 180px;
}

.tooltip-id {
  font-family: 'Rajdhani', monospace;
  font-size: 14px;
  font-weight: 600;
  color: #00E5FF;
  margin-bottom: 4px;
}

.tooltip-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tooltip-badge {
  font-size: 11px;
  color: #fff;
  padding: 1px 6px;
  border-radius: 3px;
  font-weight: 500;
}

.tooltip-owner {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}
</style>
