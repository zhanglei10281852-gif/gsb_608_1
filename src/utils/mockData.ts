import type { Container, ContainerStatus, ContainerType, YardStats } from '../types'
import { YARD_CONFIG, STATUS_LABELS } from '../types'

const OWNERS = [
  '中远海运', '马士基', '地中海航运', '达飞轮船', '赫伯罗特',
  '中远集运', '东方海外', '长荣海运', '阳明海运', '万海航运',
  '现代商船', '太平船务', '海丰国际', '中外运', '招商局物流'
]

const PREFIXES = ['COSC', 'MSKU', 'MEDU', 'CMDU', 'HLCU', 'OOCU', 'EMCU', 'YMLU', 'WHLU', 'HDMU']

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function generateContainerNo(): string {
  const prefix = randomItem(PREFIXES)
  const numbers = Array.from({ length: 7 }, () => randomInt(0, 9)).join('')
  return prefix + numbers
}

function generateDate(baseDate: Date, daysOffset: number): string {
  const date = new Date(baseDate)
  date.setDate(date.getDate() + daysOffset)
  return date.toISOString().split('T')[0]
}

function generateContainers(count: number): Container[] {
  const containers: Container[] = []
  const usedPositions = new Set<string>()
  const today = new Date()

  const statuses: ContainerStatus[] = ['import', 'export', 'transit', 'empty']
  const types: ContainerType[] = ['20GP', '40GP', '40HQ']

  const totalSlots = YARD_CONFIG.COLUMNS * YARD_CONFIG.ROWS * YARD_CONFIG.TIERS
  const targetCount = Math.min(count, Math.floor(totalSlots * 0.6))

  while (containers.length < targetCount) {
    const column = randomInt(0, YARD_CONFIG.COLUMNS - 1)
    const row = randomInt(0, YARD_CONFIG.ROWS - 1)
    const tier = randomInt(0, YARD_CONFIG.TIERS - 1)
    const posKey = `${column}-${row}-${tier}`

    if (usedPositions.has(posKey)) continue

    let hasSupport = true
    if (tier > 0) {
      const belowKey = `${column}-${row}-${tier - 1}`
      hasSupport = usedPositions.has(belowKey)
    }

    if (!hasSupport) continue

    usedPositions.add(posKey)

    const arrivalDays = randomInt(-30, 0)
    const departureDays = randomInt(1, 30)

    containers.push({
      id: `container-${containers.length}`,
      containerNo: generateContainerNo(),
      type: randomItem(types),
      status: randomItem(statuses),
      owner: randomItem(OWNERS),
      arrivalDate: generateDate(today, arrivalDays),
      departureDate: generateDate(today, departureDays),
      position: { column, row, tier }
    })
  }

  return containers
}

export function generateYardData(containerCount: number = 300): Container[] {
  return generateContainers(containerCount)
}

export function calculateYardStats(containers: Container[]): YardStats {
  const totalCapacity = YARD_CONFIG.COLUMNS * YARD_CONFIG.ROWS * YARD_CONFIG.TIERS
  const totalContainers = containers.length

  const statusCounts: Record<ContainerStatus, number> = {
    import: 0,
    export: 0,
    transit: 0,
    empty: 0
  }

  const columnHeights = new Array(YARD_CONFIG.COLUMNS).fill(0)
  let totalHeight = 0

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const threeDaysLater = new Date(today)
  threeDaysLater.setDate(threeDaysLater.getDate() + 3)

  const upcomingDepartures: Container[] = []

  containers.forEach(container => {
    statusCounts[container.status]++
    
    const height = container.position.tier + 1
    if (height > columnHeights[container.position.column]) {
      columnHeights[container.position.column] = height
    }
    totalHeight += height

    const depDate = new Date(container.departureDate)
    if (depDate >= today && depDate <= threeDaysLater) {
      upcomingDepartures.push(container)
    }
  })

  upcomingDepartures.sort((a, b) => 
    new Date(a.departureDate).getTime() - new Date(b.departureDate).getTime()
  )

  const columnOccupancy = columnHeights.map(h => h / YARD_CONFIG.TIERS)

  return {
    totalContainers,
    totalCapacity,
    occupancyRate: totalContainers / totalCapacity,
    averageHeight: totalContainers > 0 ? totalHeight / totalContainers : 0,
    statusCounts,
    columnOccupancy,
    upcomingDepartures
  }
}

export function getStatusLabel(status: ContainerStatus): string {
  return STATUS_LABELS[status]
}

export function findContainerByNo(containers: Container[], containerNo: string): Container | undefined {
  return containers.find(c => 
    c.containerNo.toLowerCase().includes(containerNo.toLowerCase())
  )
}

export function getContainersAbove(
  containers: Container[],
  target: Container
): Container[] {
  return containers
    .filter(c => 
      c.position.column === target.position.column &&
      c.position.row === target.position.row &&
      c.position.tier > target.position.tier
    )
    .sort((a, b) => b.position.tier - a.position.tier)
}

export function findEmptyPosition(
  containers: Container[],
  excludeColumn?: number,
  excludeRow?: number
): { column: number; row: number; tier: number } | null {
  const occupied = new Set(
    containers.map(c => `${c.position.column}-${c.position.row}-${c.position.tier}`)
  )

  for (let col = 0; col < YARD_CONFIG.COLUMNS; col++) {
    for (let row = 0; row < YARD_CONFIG.ROWS; row++) {
      if (col === excludeColumn && row === excludeRow) continue
      
      for (let tier = 0; tier < YARD_CONFIG.TIERS; tier++) {
        const key = `${col}-${row}-${tier}`
        if (!occupied.has(key)) {
          let hasSupport = true
          if (tier > 0) {
            const belowKey = `${col}-${row}-${tier - 1}`
            hasSupport = occupied.has(belowKey)
          }
          if (hasSupport || tier === 0) {
            return { column: col, row, tier }
          }
        }
      }
    }
  }

  return null
}
