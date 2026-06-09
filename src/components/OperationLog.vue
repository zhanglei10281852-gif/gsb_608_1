<script setup lang="ts">
import { ref } from 'vue';
import { useYardStore } from '@/stores/yardStore';
import { Activity, ChevronDown, ChevronUp } from 'lucide-vue-next';

const store = useYardStore();
const expanded = ref(true);
</script>

<template>
  <div class="op-log hud-panel hud-panel-corner" :class="{ collapsed: !expanded }">
    <div class="log-header" @click="expanded = !expanded">
      <Activity :size="13" />
      <span class="title-orbitron">OPERATION LOG</span>
      <span class="log-count">{{ store.lastOperationLog.length }}</span>
      <component :is="expanded ? ChevronDown : ChevronUp" :size="14" class="arrow" />
    </div>
    <div v-if="expanded" class="log-list scrollbar-thin">
      <div v-if="store.lastOperationLog.length === 0" class="empty">暂无操作记录</div>
      <div v-for="(line, i) in store.lastOperationLog" :key="i" class="log-line">
        {{ line }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.op-log {
  position: absolute;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  width: 520px;
  max-height: 200px;
  border-radius: 6px;
  z-index: 5;
  display: flex;
  flex-direction: column;
}
.op-log.collapsed { max-height: 36px; }
.log-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-bottom: 1px solid var(--border-line);
  cursor: pointer;
  color: var(--accent-cyan);
  font-size: 11px;
  letter-spacing: 2px;
}
.log-count {
  background: rgba(56, 224, 255, 0.15);
  border: 1px solid var(--accent-cyan);
  border-radius: 10px;
  padding: 1px 8px;
  font-size: 10px;
  margin-left: 4px;
}
.arrow { margin-left: auto; }
.log-list {
  padding: 8px 14px;
  overflow-y: auto;
  font-size: 11px;
  line-height: 1.7;
  color: var(--text-dim);
}
.log-line {
  border-left: 2px solid var(--accent-cyan);
  padding-left: 8px;
  margin-bottom: 2px;
}
.empty {
  text-align: center;
  padding: 8px 0;
  color: var(--text-dim);
}
</style>
