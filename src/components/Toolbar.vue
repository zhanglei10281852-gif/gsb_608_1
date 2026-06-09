<script setup lang="ts">
import { ref } from 'vue';
import { Eye, Search, Thermometer, RefreshCw } from 'lucide-vue-next';

const emit = defineEmits<{
  (e: 'setView', view: 'top' | 'side' | 'iso'): void;
  (e: 'toggleHeatmap'): void;
  (e: 'search', no: string): void;
  (e: 'refresh'): void;
}>();

defineProps<{
  heatmapMode: boolean;
  isAnimating: boolean;
}>();

const searchQuery = ref('');

function doSearch() {
  if (searchQuery.value.trim()) {
    emit('search', searchQuery.value.trim());
  }
}
</script>

<template>
  <div class="absolute top-0 left-0 right-0 z-20 px-4 py-3 flex items-center gap-4" style="background: linear-gradient(180deg, rgba(15,23,42,0.95) 0%, rgba(15,23,42,0) 100%);">
    <div class="flex items-center gap-2">
      <div class="text-xl font-bold text-white mr-4">
        <span class="text-cyan-400">集装箱</span>堆场可视化系统
      </div>

      <div class="flex items-center bg-slate-800/80 rounded-lg p-1 gap-1">
        <button
          @click="emit('setView', 'iso')"
          class="px-3 py-1.5 text-sm rounded-md text-slate-300 hover:text-white hover:bg-slate-700 transition-all flex items-center gap-1.5"
          title="鸟瞰视角"
        >
          <Eye class="w-4 h-4" /> 鸟瞰
        </button>
        <button
          @click="emit('setView', 'top')"
          class="px-3 py-1.5 text-sm rounded-md text-slate-300 hover:text-white hover:bg-slate-700 transition-all flex items-center gap-1.5"
          title="俯视视角"
        >
          <Eye class="w-4 h-4" /> 俯视
        </button>
        <button
          @click="emit('setView', 'side')"
          class="px-3 py-1.5 text-sm rounded-md text-slate-300 hover:text-white hover:bg-slate-700 transition-all flex items-center gap-1.5"
          title="侧视视角"
        >
          <Eye class="w-4 h-4" /> 侧视
        </button>
      </div>

      <button
        @click="emit('toggleHeatmap')"
        :class="[
          'px-3 py-1.5 text-sm rounded-md transition-all flex items-center gap-1.5',
          heatmapMode ? 'bg-orange-500 text-white' : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700'
        ]"
        title="热力图模式"
      >
        <Thermometer class="w-4 h-4" /> 热力图
      </button>

      <button
        @click="emit('refresh')"
        :disabled="isAnimating"
        class="px-3 py-1.5 text-sm rounded-md bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700 transition-all flex items-center gap-1.5 disabled:opacity-50"
        title="重新生成数据"
      >
        <RefreshCw class="w-4 h-4" /> 刷新
      </button>
    </div>

    <div class="flex-1"></div>

    <div class="flex items-center gap-2">
      <div class="relative">
        <input
          v-model="searchQuery"
          @keyup.enter="doSearch"
          type="text"
          placeholder="输入箱号搜索..."
          class="bg-slate-800/80 border border-slate-700 rounded-lg px-4 py-1.5 pl-9 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-56"
        />
        <Search class="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
      </div>
      <button
        @click="doSearch"
        class="px-4 py-1.5 text-sm rounded-md bg-cyan-600 text-white hover:bg-cyan-500 transition-all"
      >
        定位
      </button>
    </div>
  </div>
</template>
