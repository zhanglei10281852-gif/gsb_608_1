<template>
  <div class="app-container">
    <div class="scene-container" ref="sceneContainer">
      <div class="control-panel">
        <div class="control-group">
          <div class="control-group-title">视角控制</div>
          <button 
            class="btn" 
            :class="{ active: currentView === 'top' }"
            @click="setView('top')"
          >
            俯视
          </button>
          <button 
            class="btn" 
            :class="{ active: currentView === 'side' }"
            @click="setView('side')"
          >
            侧视
          </button>
          <button 
            class="btn" 
            :class="{ active: currentView === 'bird' }"
            @click="setView('bird')"
          >
            鸟瞰
          </button>
        </div>

        <div class="control-group">
          <div class="control-group-title">显示模式</div>
          <button 
            class="btn" 
            :class="{ active: !isHeatmapMode }"
            @click="toggleHeatmap(false)"
          >
            正常
          </button>
          <button 
            class="btn" 
            :class="{ active: isHeatmapMode }"
            @click="toggleHeatmap(true)"
          >
            热力图
          </button>
          <div class="legend" v-if="isHeatmapMode">
            <div class="legend-item">
              <div class="legend-color" style="background: #ffffff;"></div>
              <span>空</span>
            </div>
            <div class="legend-item">
              <div class="legend-color" style="background: #ffcc00;"></div>
              <span>低</span>
            </div>
            <div class="legend-item">
              <div class="legend-color" style="background: #ff6600;"></div>
              <span>中</span>
            </div>
            <div class="legend-item">
              <div class="legend-color" style="background: #cc0000;"></div>
              <span>满</span>
            </div>
          </div>
          <div class="legend" v-else>
            <div class="legend-item">
              <div class="legend-color" style="background: #3b82f6;"></div>
              <span>进口</span>
            </div>
            <div class="legend-item">
              <div class="legend-color" style="background: #ef4444;"></div>
              <span>出口</span>
            </div>
            <div class="legend-item">
              <div class="legend-color" style="background: #f59e0b;"></div>
              <span>中转</span>
            </div>
            <div class="legend-item">
              <div class="legend-color" style="background: #9ca3af;"></div>
              <span>空箱</span>
            </div>
          </div>
        </div>

        <div class="control-group">
          <div class="control-group-title">集装箱搜索</div>
          <div class="search-box">
            <input 
              type="text" 
              class="search-input" 
              v-model="searchQuery"
              placeholder="输入箱号搜索..."
              @keyup.enter="searchContainer"
            />
            <button class="btn" @click="searchContainer">搜索</button>
          </div>
        </div>

        <div class="control-group" v-if="selectedContainer">
          <div class="control-group-title">调度操作</div>
          <button 
            class="btn" 
            @click="performPickup"
            :disabled="isSimulating"
          >
            执行出箱
          </button>
          <div class="simulation-info" v-if="isSimulating">
            <div>
              <span class="simulation-status">模拟进行中...</span>
            </div>
            <div style="margin-top: 8px;">
              翻箱次数: {{ rehandleCount }}
            </div>
          </div>
          <div class="simulation-info" v-else-if="lastRehandleCount >= 0">
            <div>
              <span class="simulation-status">模拟完成</span>
            </div>
            <div style="margin-top: 8px;">
              本次翻箱次数: {{ lastRehandleCount }}
            </div>
          </div>
        </div>
      </div>

      <div 
        class="tooltip" 
        v-if="hoverInfo"
        :style="{ left: hoverInfo.screenX + 15 + 'px', top: hoverInfo.screenY + 15 + 'px' }"
      >
        <div class="tooltip-title">{{ hoverInfo.container.containerNo }}</div>
        <div class="tooltip-item">
          <span class="tooltip-label">状态:</span>
          <span>{{ getStatusLabel(hoverInfo.container.status) }}</span>
        </div>
        <div class="tooltip-item">
          <span class="tooltip-label">货主:</span>
          <span>{{ hoverInfo.container.owner }}</span>
        </div>
        <div class="tooltip-item">
          <span class="tooltip-label">位置:</span>
          <span>{{ hoverInfo.container.position.column + 1 }}列-{{ hoverInfo.container.position.row + 1 }}排-{{ hoverInfo.container.position.tier + 1 }}层</span>
        </div>
      </div>
    </div>

    <div class="stats-panel">
      <div class="stats-title">堆场统计</div>

      <div class="stats-section">
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-value">{{ yardStats.totalContainers }}</div>
            <div class="stat-label">总箱量</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ yardStats.totalCapacity }}</div>
            <div class="stat-label">总容量</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ (yardStats.occupancyRate * 100).toFixed(1) }}%</div>
            <div class="stat-label">占用率</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ yardStats.averageHeight.toFixed(2) }}</div>
            <div class="stat-label">平均堆高</div>
          </div>
        </div>
      </div>

      <div class="stats-section">
        <div class="stats-section-title">箱型分布</div>
        <div ref="statusChartRef" class="chart-container"></div>
      </div>

      <div class="stats-section">
        <div class="stats-section-title">各列占用率</div>
        <div ref="columnChartRef" class="chart-container"></div>
      </div>

      <div class="stats-section" v-if="selectedContainer">
        <div class="stats-section-title">集装箱详情</div>
        <div class="detail-panel">
          <div class="detail-item">
            <span class="detail-label">箱号</span>
            <span class="detail-value">{{ selectedContainer.containerNo }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">箱型</span>
            <span class="detail-value">{{ selectedContainer.type }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">状态</span>
            <span class="detail-value">{{ getStatusLabel(selectedContainer.status) }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">货主</span>
            <span class="detail-value">{{ selectedContainer.owner }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">位置</span>
            <span class="detail-value">
              {{ selectedContainer.position.column + 1 }}列-
              {{ selectedContainer.position.row + 1 }}排-
              {{ selectedContainer.position.tier + 1 }}层
            </span>
          </div>
          <div class="detail-item">
            <span class="detail-label">到港日期</span>
            <span class="detail-value">{{ selectedContainer.arrivalDate }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">预计离港</span>
            <span class="detail-value">{{ selectedContainer.departureDate }}</span>
          </div>
        </div>
      </div>

      <div class="stats-section">
        <div class="stats-section-title">即将离港 (3天内)</div>
        <div class="departure-list">
          <div 
            class="departure-item" 
            v-for="container in yardStats.upcomingDepartures.slice(0, 8)"
            :key="container.id"
            @click="selectContainer(container)"
            style="cursor: pointer;"
          >
            <div class="departure-container">{{ container.containerNo }}</div>
            <div class="departure-date">
              {{ container.departureDate }} · {{ getStatusLabel(container.status) }}
            </div>
          </div>
          <div v-if="yardStats.upcomingDepartures.length === 0" style="text-align: center; color: #8892b0; padding: 20px;">
            暂无即将离港的箱子
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { YardScene } from './scene/YardScene'
import type { Container, ViewPreset, HoverInfo, YardStats as YardStatsType } from './types'
import { generateYardData, calculateYardStats, getStatusLabel, findContainerByNo, getContainersAbove } from './utils/mockData'
import { STATUS_COLORS } from './types'

const sceneContainer = ref<HTMLElement | null>(null)
const statusChartRef = ref<HTMLElement | null>(null)
const columnChartRef = ref<HTMLElement | null>(null)

let yardScene: YardScene | null = null
let statusChart: echarts.ECharts | null = null
let columnChart: echarts.ECharts | null = null

const containers = ref<Container[]>([])
const selectedContainer = ref<Container | null>(null)
const hoverInfo = ref<HoverInfo | null>(null)
const searchQuery = ref('')
const currentView = ref<ViewPreset>('bird')
const isHeatmapMode = ref(false)
const isSimulating = ref(false)
const rehandleCount = ref(0)
const lastRehandleCount = ref(-1)

const yardStats = computed<YardStatsType>(() => {
  return calculateYardStats(containers.value)
})

function initScene() {
  if (!sceneContainer.value) return

  yardScene = new YardScene(sceneContainer.value)
  yardScene.loadContainers(containers.value)

  yardScene.onHover = (info) => {
    hoverInfo.value = info
  }

  yardScene.onClick = (container) => {
    if (yardScene?.getIsAnimating()) return
    selectedContainer.value = container ? { ...container } : null
  }
}

function initCharts() {
  nextTick(() => {
    if (statusChartRef.value) {
      statusChart = echarts.init(statusChartRef.value)
      updateStatusChart()
    }

    if (columnChartRef.value) {
      columnChart = echarts.init(columnChartRef.value)
      updateColumnChart()
    }
  })
}

function updateStatusChart() {
  if (!statusChart) return

  const statusNames: Record<string, string> = {
    import: '进口箱',
    export: '出口箱',
    transit: '中转箱',
    empty: '空箱'
  }

  const data = Object.entries(yardStats.value.statusCounts).map(([key, value]) => ({
    name: statusNames[key],
    value: value,
    itemStyle: {
      color: '#' + STATUS_COLORS[key as keyof typeof STATUS_COLORS].toString(16).padStart(6, '0')
    }
  }))

  statusChart.setOption({
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(26, 26, 46, 0.9)',
      borderColor: '#16213e',
      textStyle: {
        color: '#fff'
      }
    },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 4,
          borderColor: '#1a1a2e',
          borderWidth: 2
        },
        label: {
          show: true,
          color: '#8892b0',
          fontSize: 11
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 14,
            fontWeight: 'bold',
            color: '#00d4ff'
          }
        },
        data: data
      }
    ]
  })
}

function updateColumnChart() {
  if (!columnChart) return

  const columns = Array.from({ length: 10 }, (_, i) => `${i + 1}列`)
  const occupancy = yardStats.value.columnOccupancy.map(v => (v * 100).toFixed(1))

  columnChart.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(26, 26, 46, 0.9)',
      borderColor: '#16213e',
      textStyle: {
        color: '#fff'
      },
      formatter: (params: any) => {
        return `${params[0].name}<br/>占用率: ${params[0].value}%`
      }
    },
    grid: {
      left: '10%',
      right: '5%',
      bottom: '15%',
      top: '10%'
    },
    xAxis: {
      type: 'category',
      data: columns,
      axisLabel: {
        color: '#8892b0',
        fontSize: 10
      },
      axisLine: {
        lineStyle: {
          color: '#374151'
        }
      }
    },
    yAxis: {
      type: 'value',
      max: 100,
      axisLabel: {
        color: '#8892b0',
        fontSize: 10,
        formatter: '{value}%'
      },
      axisLine: {
        lineStyle: {
          color: '#374151'
        }
      },
      splitLine: {
        lineStyle: {
          color: '#374151'
        }
      }
    },
    series: [
      {
        type: 'bar',
        data: occupancy.map((v, i) => ({
          value: parseFloat(v),
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#00d4ff' },
              { offset: 1, color: '#0f3460' }
            ])
          }
        })),
        barWidth: '60%'
      }
    ]
  })
}

function setView(view: ViewPreset) {
  currentView.value = view
  if (yardScene) {
    yardScene.setViewPreset(view)
  }
}

function toggleHeatmap(enabled: boolean) {
  isHeatmapMode.value = enabled
  if (yardScene) {
    yardScene.setHeatmapMode(enabled)
  }
}

function searchContainer() {
  if (!searchQuery.value || !yardScene || yardScene.getIsAnimating()) return

  const container = findContainerByNo(containers.value, searchQuery.value)
  if (container) {
    yardScene.flyToContainer(container.id)
    selectedContainer.value = { ...container }
  } else {
    alert('未找到该集装箱')
  }
}

function selectContainer(container: Container) {
  if (yardScene?.getIsAnimating()) return
  selectedContainer.value = { ...container }
  if (yardScene) {
    yardScene.flyToContainer(container.id)
  }
}

async function performPickup() {
  if (!selectedContainer.value || !yardScene || isSimulating.value) return

  isSimulating.value = true
  rehandleCount.value = 0
  lastRehandleCount.value = -1

  const targetContainer = selectedContainer.value
  const containersAbove = getContainersAbove(containers.value, targetContainer)
  
  const count = await yardScene.performPickupAnimation(targetContainer, containersAbove)
  
  rehandleCount.value = count
  lastRehandleCount.value = count

  const targetId = targetContainer.id
  containers.value = containers.value
    .filter(c => c.id !== targetId)
    .map(c => {
      const moved = containersAbove.find(ac => ac.id === c.id)
      if (moved) {
        return { ...c, position: { ...moved.position } }
      }
      return c
    })
  
  selectedContainer.value = null
  isSimulating.value = false

  updateCharts()
}

function updateCharts() {
  updateStatusChart()
  updateColumnChart()
}

function handleResize() {
  if (statusChart) statusChart.resize()
  if (columnChart) columnChart.resize()
}

watch(yardStats, () => {
  updateCharts()
}, { deep: true })

onMounted(() => {
  containers.value = generateYardData(300)
  
  nextTick(() => {
    initScene()
    initCharts()
    window.addEventListener('resize', handleResize)
  })
})

onUnmounted(() => {
  if (yardScene) {
    yardScene.dispose()
  }
  if (statusChart) {
    statusChart.dispose()
  }
  if (columnChart) {
    columnChart.dispose()
  }
  window.removeEventListener('resize', handleResize)
})
</script>
