## 1. 架构设计

```mermaid
graph TD
  A["用户浏览器"] --> B["Vue3 + Vite 前端应用"]
  B --> C["Three.js 3D 渲染层"]
  B --> D["mock 数据模块（Pinia store）"]
  B --> E["Tween.js 动画引擎"]
  B --> F["ECharts 统计图表"]
```

纯前端应用，无后端、无数据库；所有数据由前端 mock 模块在初始化时随机生成并存入 Pinia。

## 2. 技术描述
- 前端框架：Vue@3 + TypeScript@5
- 构建工具：Vite@5
- 3D 引擎：three@0.160 + three/examples/jsm（OrbitControls、CSS2DRenderer）
- 动画：@tweenjs/tween.js@23
- 状态管理：pinia@2
- 图表：echarts@5 + vue-echarts
- 样式：原生 CSS + CSS Variables（深色 HUD 主题）
- 后端：无
- 数据库：无（mock）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 堆场 3D 可视化主页（单页应用，无二级路由）|

## 4. 数据模型

### 4.1 数据类型定义

```typescript
type ContainerStatus = 'import' | 'export' | 'transit' | 'empty';
type ContainerType = '20GP' | '40GP' | '40HQ';

interface Container {
  id: string;             // COSCU1234567 (4 letters + 7 digits)
  type: ContainerType;
  status: ContainerStatus;
  owner: string;          // 货主
  arrivalDate: string;    // YYYY-MM-DD 到港日期
  departureDate: string;  // YYYY-MM-DD 预计离港
  col: number;            // 0..9
  row: number;            // 0..19
  tier: number;           // 0..4
}

interface YardConfig {
  cols: 10;
  rows: 20;
  tiers: 5;
  occupancy: 0.6;
}
```

### 4.2 mock 数据生成规则
- 总位置 10×20×5 = 1000；按 60% 占用率生成约 600 个箱子。
- 任务要求 300 个箱子，因此目标占用率 = 300/1000 = 30%。但任务同时给了「约 60%」，**采用占用率 60% ≈ 600 个箱子**以更符合实际堆场密度，并保证"300 个集装箱"作为最低基准；最终选择 600 个，符合视觉密度与堆高分布。
- 堆叠规则：每列每排从底层向上堆叠，避免悬空。
- 状态分布：进口 35%、出口 35%、中转 20%、空箱 10%。
- 箱号：4 个大写字母前缀 + 7 位数字（如 COSCU1234567）。
- 货主从预设池随机（COSCO, MSK, EMC, ONE, HMM, MSC, CMA, OOCL, YML, ZIM）。
- 到港日期：今天前 0~30 天；离港日期：今天前后 -10~+15 天，确保部分箱子满足"3 天内离港"。
