<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue';
import * as echarts from 'echarts';
import type { YardStatistics, Container } from '../types';
import { STATUS_LABELS, YARD_COLS } from '../utils/constants';
import { BarChart3, PieChart, Clock, Boxes } from 'lucide-vue-next';

const props = defineProps<{
  stats: YardStatistics;
}>();

const pieChartRef = ref<HTMLDivElement>();
const barChartRef = ref<HTMLDivElement>();
let pieChart: echarts.ECharts | null = null;
let barChart: echarts.ECharts | null = null;

function formatDate(date: Date): string {
  return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
}

function initCharts() {
  if (pieChartRef.value) {
    pieChart = echarts.init(pieChartRef.value, 'dark');
  }
  if (barChartRef.value) {
    barChart = echarts.init(barChartRef.value, 'dark');
  }
  updateCharts();
}

function updateCharts() {
  if (!pieChart || !barChart) return;

  const statusData = [
    { value: props.stats.statusCounts.import, name: STATUS_LABELS.import, itemStyle: { color: '#3b82f6' } },
    { value: props.stats.statusCounts.export, name: STATUS_LABELS.export, itemStyle: { color: '#ef4444' } },
    { value: props.stats.statusCounts.transit, name: STATUS_LABELS.transit, itemStyle: { color: '#eab308' } },
    { value: props.stats.statusCounts.empty, name: STATUS_LABELS.empty, itemStyle: { color: '#6b7280' } }
  ];

  pieChart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    series: [{
      type: 'pie',
      radius: ['45%', '70%'],
      center: ['50%', '50%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 4, borderColor: '#0f172a', borderWidth: 2 },
      label: { show: true, fontSize: 11, color: '#94a3b8' },
      data: statusData
    }]
  });

  const colLabels = Array.from({ length: YARD_COLS }, (_, i) => `${i}列`);
  barChart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', formatter: (params: any) => {
      const p = params[0];
      return `${p.name}<br/>占用率: ${(p.value * 100).toFixed(1)}%`;
    }},
    grid: { left: 40, right: 10, top: 10, bottom: 25 },
    xAxis: {
      type: 'category',
      data: colLabels,
      axisLabel: { color: '#64748b', fontSize: 10 },
      axisLine: { lineStyle: { color: '#334155' } }
    },
    yAxis: {
      type: 'value',
      max: 1,
      axisLabel: { color: '#64748b', fontSize: 10, formatter: (v: number) => `${(v * 100).toFixed(0)}%` },
      splitLine: { lineStyle: { color: '#1e293b' } }
    },
    series: [{
      type: 'bar',
      data: props.stats.columnOccupancy.map(v => ({
        value: v,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#06b6d4' },
            { offset: 1, color: '#0e7490' }
          ]),
          borderRadius: [3, 3, 0, 0]
        }
      })),
      barWidth: '60%'
    }]
  });
}

function handleResize() {
  pieChart?.resize();
  barChart?.resize();
}

onMounted(() => {
  initCharts();
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  pieChart?.dispose();
  barChart?.dispose();
});

watch(() => props.stats, () => {
  updateCharts();
}, { deep: true });
</script>

<template>
  <div class="h-full flex flex-col">
    <div class="px-4 py-3 border-b border-slate-700/50">
      <h3 class="text-white font-semibold flex items-center gap-2">
        <BarChart3 class="w-5 h-5 text-cyan-400" />
        堆场统计
      </h3>
    </div>

    <div class="flex-1 overflow-y-auto p-4 space-y-4">
      <div class="grid grid-cols-2 gap-3">
        <div class="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
          <div class="text-xs text-slate-500 mb-1 flex items-center gap-1">
            <Boxes class="w-3 h-3" /> 总箱量
          </div>
          <div class="text-2xl font-bold text-white font-mono">{{ stats.totalContainers }}</div>
          <div class="text-xs text-slate-500">/ {{ stats.totalCapacity }}</div>
        </div>
        <div class="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
          <div class="text-xs text-slate-500 mb-1">占用率</div>
          <div class="text-2xl font-bold text-cyan-400 font-mono">{{ (stats.occupancyRate * 100).toFixed(1) }}%</div>
          <div class="w-full bg-slate-700 rounded-full h-1.5 mt-1">
            <div class="bg-cyan-500 h-1.5 rounded-full transition-all" :style="{ width: (stats.occupancyRate * 100) + '%' }"></div>
          </div>
        </div>
        <div class="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
          <div class="text-xs text-slate-500 mb-1">平均堆高</div>
          <div class="text-2xl font-bold text-orange-400 font-mono">{{ stats.averageHeight.toFixed(2) }}</div>
          <div class="text-xs text-slate-500">层</div>
        </div>
        <div class="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
          <div class="text-xs text-slate-500 mb-1 flex items-center gap-1">
            <Clock class="w-3 h-3 text-orange-400" /> 即将离港
          </div>
          <div class="text-2xl font-bold text-orange-400 font-mono">{{ stats.departingSoon.length }}</div>
          <div class="text-xs text-slate-500">3天内</div>
        </div>
      </div>

      <div class="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
        <div class="text-xs text-slate-500 mb-2 flex items-center gap-1">
          <PieChart class="w-3 h-3" /> 状态分布
        </div>
        <div ref="pieChartRef" class="h-36"></div>
      </div>

      <div class="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
        <div class="text-xs text-slate-500 mb-2 flex items-center gap-1">
          <BarChart3 class="w-3 h-3" /> 各列占用率
        </div>
        <div ref="barChartRef" class="h-36"></div>
      </div>

      <div class="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
        <div class="text-xs text-slate-500 mb-2 flex items-center gap-1">
          <Clock class="w-3 h-3 text-orange-400" /> 即将离港箱子
        </div>
        <div class="space-y-2 max-h-40 overflow-y-auto">
          <div
            v-for="c in stats.departingSoon.slice(0, 8)"
            :key="c.id"
            class="flex items-center justify-between text-xs py-1.5 px-2 rounded bg-slate-700/30"
          >
            <span class="font-mono text-slate-300">{{ c.containerNo.slice(0, 11) }}</span>
            <span class="text-orange-400">{{ formatDate(c.etaDeparture) }}</span>
          </div>
          <div v-if="stats.departingSoon.length === 0" class="text-slate-500 text-center py-2 text-xs">
            暂无即将离港箱子
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
