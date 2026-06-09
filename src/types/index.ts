export type ContainerStatus = 'import' | 'export' | 'transit' | 'empty'

export type ContainerType = '20GP' | '40GP' | '40HQ'

export interface ContainerPosition {
  column: number
  row: number
  tier: number
}

export interface Container {
  id: string
  containerNo: string
  type: ContainerType
  status: ContainerStatus
  owner: string
  arrivalDate: string
  departureDate: string
  position: ContainerPosition
}

export interface YardStats {
  totalContainers: number
  totalCapacity: number
  occupancyRate: number
  averageHeight: number
  statusCounts: Record<ContainerStatus, number>
  columnOccupancy: number[]
  upcomingDepartures: Container[]
}

export const YARD_CONFIG = {
  COLUMNS: 10,
  ROWS: 20,
  TIERS: 5,
  CONTAINER_WIDTH: 6,
  CONTAINER_DEPTH: 2.4,
  CONTAINER_HEIGHT: 2.6,
  GAP: 0.3,
  SCALE: 1
} as const

export const STATUS_COLORS: Record<ContainerStatus, number> = {
  import: 0x3b82f6,
  export: 0xef4444,
  transit: 0xf59e0b,
  empty: 0x9ca3af
}

export const STATUS_LABELS: Record<ContainerStatus, string> = {
  import: '进口箱',
  export: '出口箱',
  transit: '中转箱',
  empty: '空箱'
}
