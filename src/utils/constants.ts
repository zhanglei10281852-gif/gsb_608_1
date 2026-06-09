export const YARD_COLS = 10;
export const YARD_ROWS = 20;
export const YARD_TIERS = 5;
export const TOTAL_CAPACITY = YARD_COLS * YARD_ROWS * YARD_TIERS;

export const CONTAINER_WIDTH = 1.2;
export const CONTAINER_LENGTH = 3.0;
export const CONTAINER_HEIGHT = 1.3;
export const GAP_X = 0.15;
export const GAP_Z = 0.15;
export const GAP_Y = 0.05;

export const STATUS_COLORS: Record<string, number> = {
  import: 0x3b82f6,
  export: 0xef4444,
  transit: 0xeab308,
  empty: 0x6b7280
};

export const STATUS_LABELS: Record<string, string> = {
  import: '进口',
  export: '出口',
  transit: '中转',
  empty: '空箱'
};

export const OWNER_PREFIXES = ['COSCO', 'MAERSK', 'EVERGREEN', 'MSC', 'CMA', 'HAPAG', 'OOCL', 'YANGMING'];

export const CHINA_OWNERS = ['中远海运', '中外运', '招商局', '中谷物流', '安通控股'];

export const VIEW_PRESETS = {
  top: { position: { x: 0, y: 60, z: 0 }, target: { x: 0, y: 0, z: 0 } },
  side: { position: { x: 60, y: 8, z: 0 }, target: { x: 0, y: 2, z: 0 } },
  iso: { position: { x: 35, y: 35, z: 35 }, target: { x: 0, y: 2, z: 0 } }
};
