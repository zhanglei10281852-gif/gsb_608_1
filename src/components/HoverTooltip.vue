<script setup lang="ts">
import type { Container } from '../types';
import { STATUS_LABELS } from '../utils/constants';

defineProps<{
  container: Container | null;
  x: number;
  y: number;
}>();

const statusColors: Record<string, string> = {
  import: 'bg-blue-500',
  export: 'bg-red-500',
  transit: 'bg-yellow-500',
  empty: 'bg-gray-500'
};
</script>

<template>
  <div
    v-if="container"
    class="fixed pointer-events-none z-50 px-3 py-2 rounded-lg shadow-xl border border-slate-600"
    style="background: rgba(15, 23, 42, 0.95); backdrop-filter: blur(8px);"
    :style="{
      left: x + 15 + 'px',
      top: y + 15 + 'px',
      transform: 'translateY(-50%)'
    }"
  >
    <div class="flex items-center gap-2 mb-1">
      <span :class="[statusColors[container.status], 'w-3 h-3 rounded-full']"></span>
      <span class="text-cyan-400 font-mono font-bold text-sm">{{ container.containerNo }}</span>
    </div>
    <div class="text-xs text-slate-300 space-y-0.5">
      <div><span class="text-slate-500">状态:</span> {{ STATUS_LABELS[container.status] }}</div>
      <div><span class="text-slate-500">货主:</span> {{ container.owner }}</div>
      <div><span class="text-slate-500">位置:</span> {{ container.position.col }}-{{ container.position.row }}-{{ container.position.tier }}</div>
    </div>
  </div>
</template>
