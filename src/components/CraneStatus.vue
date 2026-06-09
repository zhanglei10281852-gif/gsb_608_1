<template>
  <Transition name="fade-up">
    <div v-if="store.craneState.isAnimating" class="crane-status">
      <div class="crane-indicator">
        <div class="crane-pulse" />
        <span class="crane-label">调度中</span>
      </div>
      <div class="crane-step">{{ store.craneState.currentStep }}</div>
      <div class="crane-counter">
        翻箱次数: <span class="counter-value">{{ store.craneState.relocationCount }}</span>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { useYardStore } from '@/stores/yardStore'

const store = useYardStore()
</script>

<style scoped>
.crane-status {
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(10, 22, 40, 0.92);
  border: 1px solid rgba(255, 170, 0, 0.4);
  border-radius: 12px;
  padding: 12px 24px;
  backdrop-filter: blur(12px);
  z-index: 30;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 0 24px rgba(255, 170, 0, 0.15);
}

.crane-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
}

.crane-pulse {
  width: 10px;
  height: 10px;
  background: #ffaa00;
  border-radius: 50%;
  animation: pulse 1.2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; box-shadow: 0 0 4px #ffaa00; }
  50% { opacity: 0.4; box-shadow: 0 0 12px #ffaa00; }
}

.crane-label {
  font-family: 'Rajdhani', sans-serif;
  font-size: 14px;
  font-weight: 600;
  color: #ffaa00;
  letter-spacing: 1px;
}

.crane-step {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
  font-family: 'Rajdhani', monospace;
}

.crane-counter {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
}

.counter-value {
  color: #00E5FF;
  font-weight: 700;
  font-family: 'Rajdhani', sans-serif;
  font-size: 16px;
}

.fade-up-enter-active,
.fade-up-leave-active {
  transition: all 0.3s ease;
}

.fade-up-enter-from,
.fade-up-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(20px);
}
</style>
