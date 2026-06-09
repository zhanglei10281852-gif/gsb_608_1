<script setup lang="ts">
import { computed } from 'vue';
import { useYardStore } from '@/stores/yardStore';
import { STATUS_LABEL } from '@/types/yard';
import { Box, MapPin, Truck, Calendar, RefreshCw } from 'lucide-vue-next';

const store = useYardStore();
const c = computed(() => store.selectedContainer);

const statusText = computed(() =>
  c.value ? STATUS_LABEL[c.value.status] : '',
);

const stackInfo = computed(() => {
  if (!c.value) return null;
  const stack = store.getContainersAt(c.value.col, c.value.row);
  const above = stack.filter((b) => b.tier > c.value!.tier).length;
  return { total: stack.length, above };
});

defineProps<{
  busy: boolean;
  relocations: number;
}>();

const emit = defineEmits<{
  (e: 'outbound'): void;
  (e: 'close'): void;
}>();
</script>

<template>
  <div v-if="c" class="detail-panel hud-panel hud-panel-corner">
    <div class="panel-header">
      <span class="title-orbitron text-cyan">CONTAINER DETAIL</span>
      <button class="close-btn" @click="emit('close')">×</button>
    </div>

    <div class="detail-id-row">
      <span :class="`status-dot status-${c.status}`"></span>
      <span class="detail-id">{{ c.id }}</span>
      <span class="detail-status-tag">{{ statusText }}</span>
    </div>

    <div class="detail-grid">
      <div class="detail-row">
        <Box :size="13" class="icon" />
        <span class="key">箱型</span>
        <span class="val">{{ c.type }}</span>
      </div>
      <div class="detail-row">
        <Truck :size="13" class="icon" />
        <span class="key">货主</span>
        <span class="val">{{ c.owner }}</span>
      </div>
      <div class="detail-row">
        <Calendar :size="13" class="icon" />
        <span class="key">到港</span>
        <span class="val">{{ c.arrivalDate }}</span>
      </div>
      <div class="detail-row">
        <Calendar :size="13" class="icon accent-orange" />
        <span class="key">预计离港</span>
        <span class="val accent-orange">{{ c.departureDate }}</span>
      </div>
      <div class="detail-row">
        <MapPin :size="13" class="icon" />
        <span class="key">堆存位置</span>
        <span class="val">列 {{ c.col + 1 }} · 排 {{ c.row + 1 }} · 层 {{ c.tier + 1 }}</span>
      </div>
    </div>

    <div v-if="stackInfo" class="stack-info">
      <div class="stack-line">
        <span class="key">该贝位总箱</span>
        <span class="val">{{ stackInfo.total }} 箱</span>
      </div>
      <div class="stack-line">
        <span class="key">上方阻挡</span>
        <span class="val" :class="{ warn: stackInfo.above > 0 }">
          {{ stackInfo.above }} 箱
        </span>
      </div>
    </div>

    <button
      class="outbound-btn btn-danger"
      :disabled="busy"
      @click="emit('outbound')"
    >
      <Truck :size="14" />
      <span>{{ busy ? '调度中...' : '执行出箱' }}</span>
    </button>

    <div class="reloc-row">
      <RefreshCw :size="12" />
      <span class="key">本次翻箱次数</span>
      <span class="reloc-val">{{ relocations }}</span>
    </div>
  </div>
</template>

<style scoped>
.detail-panel {
  position: absolute;
  top: 88px;
  right: 16px;
  width: 320px;
  padding: 14px;
  border-radius: 6px;
  z-index: 5;
}
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border-line);
  margin-bottom: 10px;
}
.text-cyan { color: var(--accent-cyan); font-size: 14px; }
.close-btn {
  width: 24px;
  height: 24px;
  padding: 0;
  font-size: 18px;
  line-height: 1;
}
.detail-id-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding: 8px;
  background: rgba(56, 224, 255, 0.06);
  border-radius: 4px;
}
.detail-id {
  font-family: 'Orbitron', sans-serif;
  font-size: 16px;
  color: var(--text-primary);
  letter-spacing: 1px;
  flex: 1;
}
.detail-status-tag {
  background: rgba(56, 224, 255, 0.15);
  border: 1px solid var(--accent-cyan);
  color: var(--accent-cyan);
  padding: 2px 8px;
  border-radius: 2px;
  font-size: 10px;
  letter-spacing: 1px;
}
.detail-grid {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}
.detail-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  padding: 6px 8px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 3px;
}
.icon { color: var(--text-dim); }
.icon.accent-orange { color: var(--accent-orange); }
.key {
  color: var(--text-dim);
  width: 64px;
}
.val { color: var(--text-primary); flex: 1; }
.val.accent-orange { color: var(--accent-orange); }

.stack-info {
  background: rgba(255, 122, 26, 0.05);
  border: 1px solid rgba(255, 122, 26, 0.3);
  padding: 8px 10px;
  border-radius: 4px;
  margin-bottom: 12px;
}
.stack-line {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  padding: 2px 0;
}
.stack-line .val.warn { color: var(--accent-red); font-weight: 600; }

.outbound-btn {
  width: 100%;
  padding: 10px;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  letter-spacing: 2px;
}
.reloc-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  padding: 6px 8px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 3px;
  font-size: 11px;
  color: var(--text-dim);
}
.reloc-val {
  margin-left: auto;
  color: var(--accent-orange);
  font-family: 'Orbitron', sans-serif;
  font-size: 14px;
}
</style>
