<template>
  <div class="legend hud-panel">
    <div class="legend-title">图例</div>
    <div class="legend-item">
      <span class="status-dot status-import"></span>
      <span>进口箱</span>
    </div>
    <div class="legend-item">
      <span class="status-dot status-export"></span>
      <span>出口箱</span>
    </div>
    <div class="legend-item">
      <span class="status-dot status-transit"></span>
      <span>中转箱</span>
    </div>
    <div class="legend-item">
      <span class="status-dot status-empty"></span>
      <span>空箱</span>
    </div>
    <div class="legend-divider"></div>
    <div class="legend-item">
      <span class="rail-line orange"></span>
      <span>龙门吊轨道</span>
    </div>
    <div class="legend-item">
      <span class="exit-marker"></span>
      <span>出口位置</span>
    </div>
  </div>
</template>

<style scoped>
.legend {
  position: absolute;
  bottom: 16px;
  right: 16px;
  padding: 10px 14px;
  border-radius: 6px;
  z-index: 5;
  font-size: 11px;
}
.legend-title {
  font-size: 10px;
  color: var(--accent-cyan);
  letter-spacing: 2px;
  margin-bottom: 6px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--border-line);
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 3px 0;
  color: var(--text-dim);
}
.legend-divider {
  height: 1px;
  background: var(--border-line);
  margin: 4px 0;
}
.rail-line.orange {
  display: inline-block;
  width: 14px;
  height: 2px;
  background: var(--accent-orange);
  box-shadow: 0 0 4px var(--accent-orange);
}
.exit-marker {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid var(--accent-green);
  box-shadow: 0 0 4px var(--accent-green);
}
</style>
