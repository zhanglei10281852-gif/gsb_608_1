<template>
  <div class="home-page">
    <Toolbar
      @view-preset="handleViewPreset"
      @dispatch="handleDispatch"
    />
    <div class="main-area">
      <YardScene ref="yardSceneRef" />
      <DetailPanel @dispatch="handleDispatch" />
      <StatsPanel />
      <CraneStatus />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import Toolbar from '@/components/Toolbar.vue'
import YardScene from '@/components/YardScene.vue'
import DetailPanel from '@/components/DetailPanel.vue'
import StatsPanel from '@/components/StatsPanel.vue'
import CraneStatus from '@/components/CraneStatus.vue'

const yardSceneRef = ref<InstanceType<typeof YardScene> | null>(null)

function handleViewPreset(preset: string) {
  yardSceneRef.value?.handleViewPreset(preset)
}

function handleDispatch() {
  yardSceneRef.value?.handleDispatch()
}
</script>

<style scoped>
.home-page {
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #0A1628;
}

.main-area {
  flex: 1;
  position: relative;
  overflow: hidden;
}
</style>
