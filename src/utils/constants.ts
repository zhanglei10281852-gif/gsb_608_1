import type { ContainerStatus, ViewPreset, YardConfig } from "@/types";

export const YARD_CONFIG: YardConfig = {
  columns: 10,
  rows: 20,
  maxTier: 5,
  occupancyRate: 0.6,
};

export const CONTAINER_SCALE = {
  width: 2.4,
  height: 2.6,
  depth: 6,
};

export const CONTAINER_GAP = 0.3;

export const STATUS_COLORS: Record<ContainerStatus, number> = {
  import: 0x2196f3,
  export: 0xf44336,
  transit: 0xffc107,
  empty: 0x9e9e9e,
};

export const STATUS_LABELS: Record<ContainerStatus, string> = {
  import: "进口",
  export: "出口",
  transit: "中转",
  empty: "空箱",
};

export const STATUS_CSS_COLORS: Record<ContainerStatus, string> = {
  import: "#2196F3",
  export: "#F44336",
  transit: "#FFC107",
  empty: "#9E9E9E",
};

export const HEATMAP_COLORS = [
  0xffffff, 0xccffcc, 0x66ff66, 0xffff00, 0xff8800, 0xff0000,
];

export const VIEW_PRESETS: Record<string, ViewPreset> = {
  top: {
    name: "俯视",
    position: { x: 0, y: 120, z: 0.1 },
    target: { x: 0, y: 0, z: 0 },
  },
  side: {
    name: "侧视",
    position: { x: 0, y: 15, z: 100 },
    target: { x: 0, y: 5, z: 0 },
  },
  bird: {
    name: "45°鸟瞰",
    position: { x: 60, y: 70, z: 80 },
    target: { x: 0, y: 0, z: 0 },
  },
};

export const OWNERS = [
  "中远海运",
  "马士基",
  "达飞轮船",
  "赫伯罗特",
  "海洋网联",
  "长荣海运",
  "阳明海运",
  "现代商船",
  "以星航运",
  "太平船务",
  "万海航运",
  "高丽海运",
];

export const CARRIER_CODES = [
  "COSU",
  "MAEU",
  "CMDU",
  "HLCU",
  "ONEU",
  "EGLV",
  "YMLU",
  "HMMU",
  "ZIMU",
  "PABU",
  "WHLC",
  "KMTC",
];

export const CRANE_RAIL_Y = 22;
export const CRANE_SPEED = 0.8;
export const EXIT_POSITION = { x: -20, y: 0, z: 0 };
export const SPREADER_DEFAULT_Y_OFFSET = -3;
