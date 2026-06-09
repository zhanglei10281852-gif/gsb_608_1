<template>
  <Transition name="slide-right">
    <div v-if="store.showDetail && store.selectedContainer" class="detail-panel">
      <div class="detail-header">
        <div class="detail-title">集装箱详情</div>
        <button class="detail-close" @click="store.selectContainer(null)">
          <X :size="18" />
        </button>
      </div>

      <div class="detail-body">
        <div class="detail-id-section">
          <div class="detail-id">{{ container.id }}</div>
          <span
            class="status-tag"
            :style="{ backgroundColor: statusCssColors[container.status] }"
          >
            {{ statusLabels[container.status] }}
          </span>
        </div>

        <div class="detail-grid">
          <div class="detail-field">
            <div class="field-label">箱型</div>
            <div class="field-value">{{ container.type }}</div>
          </div>
          <div class="detail-field">
            <div class="field-label">货主</div>
            <div class="field-value">{{ container.owner }}</div>
          </div>
          <div class="detail-field">
            <div class="field-label">到港日期</div>
            <div class="field-value">{{ container.arrivalDate }}</div>
          </div>
          <div class="detail-field">
            <div class="field-label">预计离港</div>
            <div class="field-value" :class="{ 'text-warning': isDepartingSoon }">
              {{ container.departureDate }}
            </div>
          </div>
          <div class="detail-field">
            <div class="field-label">堆存位置</div>
            <div class="field-value position-value">
              列 {{ container.column + 1 }} · 排 {{ container.row + 1 }} · 层 {{ container.tier + 1 }}
            </div>
          </div>
        </div>

        <div class="detail-actions">
          <button
            class="action-btn dispatch-action"
            :disabled="store.craneState.isAnimating"
            @click="$emit('dispatch')"
          >
            <Truck :size="16" />
            <span>执行出箱</span>
          </button>
        </div>

        <div v-if="aboveContainers.length > 0" class="above-section">
          <div class="section-title">上方集装箱（需翻箱）</div>
          <div class="above-list">
            <div v-for="c in aboveContainers" :key="c.id" class="above-item">
              <span class="above-id">{{ c.id }}</span>
              <span
                class="above-badge"
                :style="{ backgroundColor: statusCssColors[c.status] }"
              >
                {{ statusLabels[c.status] }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { X, Truck } from 'lucide-vue-next'
import { useYardStore } from '@/stores/yardStore'
import { STATUS_LABELS, STATUS_CSS_COLORS } from '@/utils/constants'

const store = useYardStore()
const statusLabels = STATUS_LABELS
const statusCssColors = STATUS_CSS_COLORS

const container = computed(() => store.selectedContainer!)

const isDepartingSoon = computed(() => {
  if (!container.value) return false
  const dep = new Date(container.value.departureDate)
  const now = new Date()
  const threeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
  return dep <= threeDays && dep >= now
})

const aboveContainers = computed(() => {
  if (!container.value) return []
  return store.getContainersAbove(container.value.column, container.value.row, container.value.tier)
})

defineEmits<{
  dispatch: []
}>()
</script>

<style scoped>
.detail-panel {
  position: absolute;
  top: 0;
  right: 0;
  width: 320px;
  height: 100%;
  background: rgba(10, 22, 40, 0.95);
  border-left: 1px solid rgba(0, 229, 255, 0.15);
  backdrop-filter: blur(16px);
  z-index: 40;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(0, 229, 255, 0.1);
}

.detail-title {
  font-family: 'Rajdhani', sans-serif;
  font-size: 16px;
  font-weight: 600;
  color: #00E5FF;
  letter-spacing: 1px;
}

.detail-close {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.2s;
}

.detail-close:hover {
  color: #00E5FF;
  background: rgba(0, 229, 255, 0.1);
}

.detail-body {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.detail-id-section {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.detail-id {
  font-family: 'Rajdhani', monospace;
  font-size: 20px;
  font-weight: 700;
  color: #fff;
  letter-spacing: 1px;
}

.status-tag {
  font-size: 12px;
  color: #fff;
  padding: 3px 10px;
  border-radius: 4px;
  font-weight: 500;
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.detail-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.field-label {
  font-size: 11px;
  color: rgba(0, 229, 255, 0.5);
  text-transform: uppercase;
  letter-spacing: 1px;
}

.field-value {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.85);
  font-family: 'Rajdhani', sans-serif;
}

.position-value {
  color: #00E5FF;
  font-weight: 600;
}

.text-warning {
  color: #FFC107;
  font-weight: 600;
}

.detail-actions {
  padding-top: 8px;
  border-top: 1px solid rgba(0, 229, 255, 0.08);
}

.action-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  font-family: 'Noto Sans SC', sans-serif;
}

.dispatch-action {
  background: rgba(0, 229, 255, 0.12);
  border: 1px solid rgba(0, 229, 255, 0.3);
  color: #00E5FF;
}

.dispatch-action:hover:not(:disabled) {
  background: rgba(0, 229, 255, 0.2);
  box-shadow: 0 0 16px rgba(0, 229, 255, 0.3);
}

.dispatch-action:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.above-section {
  padding-top: 8px;
  border-top: 1px solid rgba(0, 229, 255, 0.08);
}

.section-title {
  font-size: 12px;
  color: rgba(0, 229, 255, 0.6);
  margin-bottom: 8px;
  letter-spacing: 1px;
}

.above-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.above-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.above-id {
  font-family: 'Rajdhani', monospace;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
}

.above-badge {
  font-size: 10px;
  color: #fff;
  padding: 1px 6px;
  border-radius: 3px;
}

.slide-right-enter-active,
.slide-right-leave-active {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.slide-right-enter-from,
.slide-right-leave-to {
  transform: translateX(100%);
  opacity: 0;
}
</style>
