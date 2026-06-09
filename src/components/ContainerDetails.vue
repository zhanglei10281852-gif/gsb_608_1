<script setup lang="ts">
import type { Container } from '../types';
import { STATUS_LABELS } from '../utils/constants';
import { Package, User, Calendar, MapPin, ArrowRightCircle } from 'lucide-vue-next';

defineProps<{
  container: Container | null;
  isAnimating: boolean;
}>();

const emit = defineEmits<{
  (e: 'dispatch'): void;
}>();

function formatDate(date: Date): string {
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

function getDaysUntil(date: Date): number {
  const now = new Date();
  const diff = date.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

const statusColors: Record<string, { bg: string; text: string; border: string }> = {
  import: { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/50' },
  export: { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/50' },
  transit: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/50' },
  empty: { bg: 'bg-gray-500/20', text: 'text-gray-400', border: 'border-gray-500/50' }
};
</script>

<template>
  <div class="h-full flex flex-col">
    <div class="px-4 py-3 border-b border-slate-700/50">
      <h3 class="text-white font-semibold flex items-center gap-2">
        <Package class="w-5 h-5 text-cyan-400" />
        集装箱详情
      </h3>
    </div>

    <div v-if="!container" class="flex-1 flex items-center justify-center text-slate-500">
      <div class="text-center">
        <Package class="w-12 h-12 mx-auto mb-2 opacity-30" />
        <p>点击场景中的集装箱查看详情</p>
      </div>
    </div>

    <div v-else class="flex-1 overflow-y-auto p-4 space-y-4">
      <div :class="['rounded-lg p-4 border', statusColors[container.status].bg, statusColors[container.status].border]">
        <div class="flex items-center justify-between mb-2">
          <span class="text-2xl font-mono font-bold text-white">{{ container.containerNo }}</span>
          <span :class="['px-2 py-0.5 rounded text-xs font-medium', statusColors[container.status].text]">
            {{ STATUS_LABELS[container.status] }}
          </span>
        </div>
        <div class="text-slate-300 text-sm">{{ container.type }}</div>
      </div>

      <div class="space-y-3">
        <div class="flex items-center gap-3 text-sm">
          <User class="w-4 h-4 text-slate-500 shrink-0" />
          <div>
            <div class="text-slate-500 text-xs">货主</div>
            <div class="text-white">{{ container.owner }}</div>
          </div>
        </div>

        <div class="flex items-center gap-3 text-sm">
          <Calendar class="w-4 h-4 text-slate-500 shrink-0" />
          <div class="flex-1 grid grid-cols-2 gap-2">
            <div>
              <div class="text-slate-500 text-xs">到港日期</div>
              <div class="text-white">{{ formatDate(container.arrivalDate) }}</div>
            </div>
            <div>
              <div class="text-slate-500 text-xs">预计离港</div>
              <div :class="[getDaysUntil(container.etaDeparture) <= 3 ? 'text-orange-400' : 'text-white']">
                {{ formatDate(container.etaDeparture) }}
                <span v-if="getDaysUntil(container.etaDeparture) <= 3" class="text-xs ml-1">
                  ({{ getDaysUntil(container.etaDeparture) }}天后)
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-3 text-sm">
          <MapPin class="w-4 h-4 text-slate-500 shrink-0" />
          <div>
            <div class="text-slate-500 text-xs">堆存位置</div>
            <div class="text-white font-mono">
              第{{ container.position.col }}列 · 第{{ container.position.row }}排 · 第{{ container.position.tier }}层
            </div>
          </div>
        </div>
      </div>

      <button
        @click="emit('dispatch')"
        :disabled="isAnimating"
        class="w-full mt-4 py-3 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 text-white font-medium hover:from-orange-400 hover:to-red-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        <ArrowRightCircle class="w-5 h-5" />
        执行出箱作业
      </button>
    </div>
  </div>
</template>
