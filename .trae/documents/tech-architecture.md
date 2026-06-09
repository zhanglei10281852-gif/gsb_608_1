## 1. 架构设计

```mermaid
flowchart TB
    subgraph "前端层"
        A["Vue3 App"] --> B["3D 渲染引擎 (Three.js)"]
        A --> C["UI 组件层 (Vue3 + Tailwind)"]
        A --> D["状态管理 (Pinia)"]
    end
    subgraph "数据层"
        E["Mock 数据生成器"] --> D
        F["集装箱数据模型"] --> E
    end
    B --> G["场景管理器"]
    B --> H["交互管理器 (Raycaster)"]
    B --> I["动画管理器 (Tween.js)"]
    G --> J["集装箱网格渲染"]
    G --> K["龙门吊模型"]
    G --> L["热力图渲染"]
```

## 2. 技术说明

- 前端框架：Vue3 + TypeScript + Vite
- 3D 引擎：Three.js + OrbitControls + Raycaster
- 动画库：@tweenjs/tween.js
- 图表库：ECharts（饼图、柱状图）
- 状态管理：Pinia
- 样式：Tailwind CSS
- 初始化工具：vite-init（vue-ts 模板）
- 后端：无（纯前端 Mock 数据）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 堆场 3D 可视化主页面 |

## 4. 数据模型

### 4.1 数据模型定义

```mermaid
erDiagram
    Container {
        string id PK "箱号 4字母+7数字"
        string type "箱型 20GP/40GP/40HQ"
        string status "状态 进口/出口/中转/空"
        string owner "货主"
        string arrivalDate "到港日期"
        string departureDate "预计离港日期"
        int column "列 0-9"
        int row "排 0-19"
        int tier "层 0-4"
    }
    YardSlot {
        int column "列"
        int row "排"
        int tier "层"
        boolean occupied "是否占用"
    }
    Container ||--o| YardSlot : "堆存于"
```

### 4.2 数据定义

```typescript
interface Container {
  id: string
  type: '20GP' | '40GP' | '40HQ'
  status: 'import' | 'export' | 'transit' | 'empty'
  owner: string
  arrivalDate: string
  departureDate: string
  column: number
  row: number
  tier: number
}

interface YardConfig {
  columns: 10
  rows: 20
  maxTier: 5
  occupancyRate: 0.6
}

interface CraneAnimation {
  targetContainer: Container
  relocationCount: number
  steps: AnimationStep[]
}
```

## 5. 核心模块设计

### 5.1 场景管理器 (SceneManager)

- 初始化 Three.js 场景、相机、渲染器、灯光
- 管理集装箱 Mesh 的创建与更新
- 管理龙门吊模型（轨道线 + 吊具方框）
- 热力图模式切换（替换材质颜色）

### 5.2 交互管理器 (InteractionManager)

- Raycaster 鼠标悬停检测
- 悬停高亮（Emissive 发光）
- 浮动信息标签（CSS2DRenderer 或 HTML overlay）
- 点击选中 → 触发详情面板

### 5.3 动画管理器 (AnimationManager)

- 相机平滑飞行（Tween 动画）
- 龙门吊出箱动画序列
- 翻箱动画（上方箱子移至临时位置）
- 高亮闪烁动画

### 5.4 数据管理 (Pinia Store)

- 集装箱数据 CRUD
- 堆场占用状态计算
- 统计数据计算（总箱量、占用率、各状态数量、平均堆高）
- 搜索过滤

## 6. 项目目录结构

```
src/
├── components/
│   ├── YardScene.vue          # 3D 场景主组件
│   ├── Toolbar.vue            # 顶部工具栏
│   ├── DetailPanel.vue        # 右侧详情面板
│   ├── StatsPanel.vue         # 统计面板
│   ├── SearchBox.vue          # 搜索框
│   ├── ViewPresetButtons.vue  # 视角预设按钮
│   ├── HeatmapToggle.vue      # 热力图切换
│   └── CraneStatus.vue        # 龙门吊状态/翻箱统计
├── composables/
│   ├── useThreeScene.ts       # Three.js 场景初始化与管理
│   ├── useInteraction.ts      # 鼠标交互逻辑
│   ├── useAnimation.ts        # Tween 动画管理
│   ├── useCrane.ts            # 龙门吊动画逻辑
│   └── useHeatmap.ts          # 热力图模式逻辑
├── stores/
│   └── yardStore.ts           # Pinia 堆场数据 Store
├── utils/
│   ├── mockData.ts            # Mock 数据生成
│   ├── constants.ts           # 常量定义（颜色、尺寸等）
│   └── helpers.ts             # 工具函数
├── types/
│   └── index.ts               # TypeScript 类型定义
├── App.vue
└── main.ts
```
