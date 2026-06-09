<script setup lang="ts">
import { computed } from 'vue';
import VChart from 'vue-echarts';
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { PieChart, BarChart } from 'echarts/charts';
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
} from 'echarts/components';
import { useYardStore } from '@/stores/yardStore';
import { STATUS_LABEL } from '@/types/yard';

use([
  CanvasRenderer,
  PieChart,
  BarChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
]);

const store = useYardStore();

const occupancyPercent = computed(() => (store.occupancy * 100).toFixed(1));
const avgStack = computed(() => store.averageStackHeight.toFixed(2));

const pieOption = computed(() => ({
  tooltip: { trigger: 'item', backgroundColor: 'rgba(11,22,40,0.95)', borderColor: '#38e0ff', textStyle: { color: '#e6f0ff' } },
  legend: {
    bottom: 0,
    textStyle: { color: '#7d97b8', fontSize: 10 },
    itemWidth: 10,
    itemHeight: 10,
  },
  series: [
    {
      type: 'pie',
      radius: ['38%', '62%'],
      center: ['50%', '42%'],
      avoidLabelOverlap: false,
      label: { show: false },
      data: [
        { value: store.statusCount.import, name: STATUS_LABEL.import, itemStyle: { color: '#2d7dff' } },
        { value: store.statusCount.export, name: STATUS_LABEL.export, itemStyle: { color: '#e63946' } },
        { value: store.statusCount.transit, name: STATUS_LABEL.transit, itemStyle: { color: '#ffd84d' } },
        { value: store.statusCount.empty, name: STATUS_LABEL.empty, itemStyle: { color: '#8a99b3' } },
      ],
    },
  ],
}));

const barOption = computed(() => ({
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(11,22,40,0.95)',
    borderColor: '#38e0ff',
    textStyle: { color: '#e6f0ff' },
    formatter: (params: { dataIndex: number; value: number }[]) => {
      const p = params[0];
      return `第 ${p.dataIndex + 1} 列<br/>占用率: ${(p.value * 100).toFixed(1)}%`;
    },
  },
  grid: { left: 30, right: 10, top: 16, bottom: 22 },
  xAxis: {
    type: 'category',
    data: store.columnOccupancy.map((_, i) => `${i + 1}`),
    axisLine: { lineStyle: { color: '#2a4a78' } },
    axisLabel: { color: '#7d97b8', fontSize: 9 },
  },
  yAxis: {
    type: 'value',
    max: 1,
    axisLabel: {
      color: '#7d97b8',
      fontSize: 9,
      formatter: (v: number) => `${(v * 100).toFixed(0)}%`,
    },
    splitLine: { lineStyle: { color: 'rgba(120,180,255,0.08)' } },
    axisLine: { show: false },
  },
  series: [
    {
      type: 'bar',
      data: store.columnOccupancy,
      itemStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#38e0ff' },
            { offset: 1, color: '#2d7dff' },
          ],
        },
        borderRadius: [3, 3, 0, 0],
      },
      barWidth: '60%',
    },
  ],
}));

defineEmits<{
  (e: 'locate', id: string): void;
}>();
</script>

<template>
  <div class="stats-panel hud-panel hud-panel-corner scrollbar-thin">
    <div class="panel-header">
      <span class="title-orbitron text-cyan">YARD STATS</span>
      <span class="header-dim">堆场总览</span>
    </div>

    <div class="metric-grid">
      <div class="metric-card">
        <div class="metric-label">总箱量</div>
        <div class="metric-value">{{ store.totalCount }}</div>
        <div class="metric-foot">/ {{ store.totalCapacity }} TEU</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">占用率</div>
        <div class="metric-value accent">{{ occupancyPercent }}<span class="unit">%</span></div>
        <div class="bar-track">
          <div class="bar-fill" :style="{ width: `${occupancyPercent}%` }"></div>
        </div>
      </div>
      <div class="metric-card">
        <div class="metric-label">平均堆高</div>
        <div class="metric-value">{{ avgStack }}<span class="unit">层</span></div>
        <div class="metric-foot">最大 5 层</div>
      </div>
    </div>

    <div class="section-title">状态分布</div>
    <div class="chart-box">
      <VChart class="chart" :option="pieOption" autoresize />
    </div>

    <div class="section-title">各列占用率</div>
    <div class="chart-box bar-chart-box">
      <VChart class="chart" :option="barOption" autoresize />
    </div>

    <div class="section-title">即将离港 (3 天内)</div>
    <div class="upcoming-list scrollbar-thin">
      <div v-if="store.upcomingDepartures.length === 0" class="empty-text">
        近期暂无即将离港的箱子
      </div>
      <div
        v-for="c in store.upcomingDepartures.slice(0, 12)"
        :key="c.id"
        class="upcoming-item"
        @click="$emit('locate', c.id)"
      >
        <div class="up-row">
          <span :class="`status-dot status-${c.status}`"></span>
          <span class="up-id">{{ c.id }}</span>
          <span class="up-date">{{ c.departureDate }}</span>
        </div>
        <div class="up-meta">{{ c.type }} · {{ c.owner }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stats-panel {
  position: absolute;
  top: 88px;
  left: 16px;
  width: 320px;
  max-height: calc(100vh - 110px);
  padding: 14px 14px 10px;
  border-radius: 6px;
  overflow-y: auto;
  z-index: 5;
}
.panel-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 10px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--border-line);
}
.text-cyan { color: var(--accent-cyan); font-size: 14px; }
.header-dim { color: var(--text-dim); font-size: 10px; letter-spacing: 1px; }

.metric-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 8px;
  margin-bottom: 12px;
}
.metric-card {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid var(--border-line);
  padding: 8px;
  border-radius: 4px;
}
.metric-label {
  color: var(--text-dim);
  font-size: 10px;
  margin-bottom: 4px;
}
.metric-value {
  font-family: 'Orbitron', sans-serif;
  font-size: 20px;
  color: var(--text-primary);
  line-height: 1;
}
.metric-value.accent { color: var(--accent-cyan); }
.metric-value .unit {
  font-size: 10px;
  color: var(--text-dim);
  margin-left: 2px;
}
.metric-foot {
  font-size: 9px;
  color: var(--text-dim);
  margin-top: 4px;
}
.bar-track {
  height: 4px;
  background: rgba(56, 224, 255, 0.12);
  border-radius: 2px;
  margin-top: 6px;
  overflow: hidden;
}
.bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #38e0ff, #ff7a1a);
  transition: width 0.6s ease;
}
.section-title {
  font-size: 10px;
  color: var(--accent-cyan);
  letter-spacing: 2px;
  margin: 14px 0 6px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.section-title::before {
  content: '';
  width: 3px;
  height: 10px;
  background: var(--accent-cyan);
}
.chart-box {
  height: 160px;
}
.bar-chart-box {
  height: 140px;
}
.chart {
  width: 100%;
  height: 100%;
}
.upcoming-list {
  margin-top: 4px;
  max-height: 220px;
  overflow-y: auto;
}
.empty-text {
  color: var(--text-dim);
  font-size: 11px;
  text-align: center;
  padding: 16px 0;
}
.upcoming-item {
  border-left: 2px solid var(--accent-orange);
  background: rgba(255, 122, 26, 0.05);
  padding: 6px 8px;
  margin-bottom: 4px;
  cursor: pointer;
  border-radius: 0 3px 3px 0;
  transition: all 0.15s;
}
.upcoming-item:hover {
  background: rgba(255, 122, 26, 0.15);
  border-left-color: var(--accent-cyan);
}
.up-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
}
.up-id {
  color: var(--text-primary);
  flex: 1;
  font-weight: 600;
}
.up-date {
  color: var(--accent-orange);
  font-size: 10px;
}
.up-meta {
  color: var(--text-dim);
  font-size: 10px;
  margin-top: 2px;
  padding-left: 14px;
}
</style>
