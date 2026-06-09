<template>
  <Transition name="slide-right">
    <div v-if="store.showStats" class="stats-panel">
      <div class="stats-header">
        <div class="stats-title">堆场统计</div>
        <button class="stats-close" @click="store.toggleStats()">
          <X :size="18" />
        </button>
      </div>

      <div class="stats-body">
        <div class="stats-cards">
          <div class="stat-card">
            <div class="stat-value">{{ stats.totalContainers }}</div>
            <div class="stat-label">总箱量</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ stats.totalCapacity }}</div>
            <div class="stat-label">总容量</div>
          </div>
          <div class="stat-card accent">
            <div class="stat-value">{{ (stats.occupancyRate * 100).toFixed(1) }}%</div>
            <div class="stat-label">占用率</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ stats.averageHeight.toFixed(1) }}</div>
            <div class="stat-label">平均堆高</div>
          </div>
        </div>

        <div class="chart-section">
          <div class="chart-title">状态分布</div>
          <div ref="pieChartRef" class="chart-container pie-chart" />
        </div>

        <div class="chart-section">
          <div class="chart-title">各列占用率</div>
          <div ref="barChartRef" class="chart-container bar-chart" />
        </div>

        <div class="depart-section">
          <div class="chart-title">即将离港（3天内）</div>
          <div class="depart-list">
            <div v-if="stats.departingSoon.length === 0" class="depart-empty">
              暂无即将离港的集装箱
            </div>
            <div
              v-for="c in stats.departingSoon"
              :key="c.id"
              class="depart-item"
              @click="store.selectContainer(c)"
            >
              <div class="depart-id">{{ c.id }}</div>
              <div class="depart-info">
                <span
                  class="depart-badge"
                  :style="{ backgroundColor: statusCssColors[c.status] }"
                >
                  {{ statusLabels[c.status] }}
                </span>
                <span class="depart-date">{{ c.departureDate }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { X } from 'lucide-vue-next'
import * as echarts from 'echarts'
import { useYardStore } from '@/stores/yardStore'
import { STATUS_LABELS, STATUS_CSS_COLORS, YARD_CONFIG } from '@/utils/constants'
import type { ContainerStatus } from '@/types'

const store = useYardStore()
const statusLabels = STATUS_LABELS
const statusCssColors = STATUS_CSS_COLORS

const pieChartRef = ref<HTMLDivElement>()
const barChartRef = ref<HTMLDivElement>()
let pieChart: echarts.ECharts | null = null
let barChart: echarts.ECharts | null = null

const stats = computed(() => store.stats)

function initCharts() {
  nextTick(() => {
    if (pieChartRef.value && !pieChart) {
      pieChart = echarts.init(pieChartRef.value, 'dark')
    }
    if (barChartRef.value && !barChart) {
      barChart = echarts.init(barChartRef.value, 'dark')
    }
    updateCharts()
  })
}

function updateCharts() {
  if (pieChart) {
    const data = (Object.entries(stats.value.statusCounts) as [ContainerStatus, number][]).map(
      ([status, count]) => ({
        name: statusLabels[status],
        value: count,
        itemStyle: { color: statusCssColors[status] },
      })
    )
    pieChart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(10, 22, 40, 0.9)',
        borderColor: 'rgba(0, 229, 255, 0.3)',
        textStyle: { color: '#fff' },
      },
      series: [{
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['50%', '50%'],
        data,
        label: {
          color: 'rgba(255, 255, 255, 0.7)',
          fontSize: 11,
        },
        labelLine: {
          lineStyle: { color: 'rgba(255, 255, 255, 0.3)' },
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(0, 229, 255, 0.5)',
          },
        },
      }],
    })
  }

  if (barChart) {
    const maxPerColumn = YARD_CONFIG.rows * YARD_CONFIG.maxTier
    const data = stats.value.columnOccupancy.map((count, idx) => ({
      value: ((count / maxPerColumn) * 100).toFixed(1),
      count,
    }))

    barChart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(10, 22, 40, 0.9)',
        borderColor: 'rgba(0, 229, 255, 0.3)',
        textStyle: { color: '#fff' },
        formatter: (params: any) => {
          const p = params[0]
          return `列 ${p.dataIndex + 1}<br/>占用率: ${p.value}%<br/>箱数: ${data[p.dataIndex].count}`
        },
      },
      grid: {
        left: 40,
        right: 10,
        top: 10,
        bottom: 24,
      },
      xAxis: {
        type: 'category',
        data: data.map((_, i) => `${i + 1}`),
        axisLabel: { color: 'rgba(255, 255, 255, 0.5)', fontSize: 10 },
        axisLine: { lineStyle: { color: 'rgba(0, 229, 255, 0.15)' } },
      },
      yAxis: {
        type: 'value',
        max: 100,
        axisLabel: {
          color: 'rgba(255, 255, 255, 0.4)',
          fontSize: 10,
          formatter: '{value}%',
        },
        splitLine: { lineStyle: { color: 'rgba(255, 255, 255, 0.05)' } },
      },
      series: [{
        type: 'bar',
        data: data.map(d => Number(d.value)),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#00E5FF' },
            { offset: 1, color: 'rgba(0, 229, 255, 0.2)' },
          ]),
          borderRadius: [3, 3, 0, 0],
        },
        barWidth: '60%',
      }],
    })
  }
}

watch(() => store.showStats, (val) => {
  if (val) {
    nextTick(() => initCharts())
  }
})

watch(() => store.containers.length, () => {
  if (store.showStats) updateCharts()
})

onMounted(() => {
  if (store.showStats) initCharts()
})
</script>

<style scoped>
.stats-panel {
  position: absolute;
  top: 0;
  right: 0;
  width: 340px;
  height: 100%;
  background: rgba(10, 22, 40, 0.95);
  border-left: 1px solid rgba(0, 229, 255, 0.15);
  backdrop-filter: blur(16px);
  z-index: 40;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.stats-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(0, 229, 255, 0.1);
}

.stats-title {
  font-family: 'Rajdhani', sans-serif;
  font-size: 16px;
  font-weight: 600;
  color: #00E5FF;
  letter-spacing: 1px;
}

.stats-close {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.2s;
}

.stats-close:hover {
  color: #00E5FF;
  background: rgba(0, 229, 255, 0.1);
}

.stats-body {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.stats-cards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.stat-card {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(0, 229, 255, 0.08);
  border-radius: 10px;
  padding: 14px;
  text-align: center;
}

.stat-card.accent {
  background: rgba(0, 229, 255, 0.06);
  border-color: rgba(0, 229, 255, 0.2);
}

.stat-value {
  font-family: 'Rajdhani', sans-serif;
  font-size: 24px;
  font-weight: 700;
  color: #fff;
}

.stat-card.accent .stat-value {
  color: #00E5FF;
}

.stat-label {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  margin-top: 2px;
  letter-spacing: 1px;
}

.chart-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.chart-title {
  font-size: 12px;
  color: rgba(0, 229, 255, 0.6);
  letter-spacing: 1px;
}

.chart-container {
  width: 100%;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 10px;
  border: 1px solid rgba(0, 229, 255, 0.06);
}

.pie-chart {
  height: 200px;
}

.bar-chart {
  height: 160px;
}

.depart-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.depart-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 200px;
  overflow-y: auto;
}

.depart-empty {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.3);
  text-align: center;
  padding: 16px;
}

.depart-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  cursor: pointer;
  transition: all 0.2s;
}

.depart-item:hover {
  background: rgba(0, 229, 255, 0.06);
  border-color: rgba(0, 229, 255, 0.2);
}

.depart-id {
  font-family: 'Rajdhani', monospace;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
}

.depart-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.depart-badge {
  font-size: 10px;
  color: #fff;
  padding: 1px 6px;
  border-radius: 3px;
}

.depart-date {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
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
