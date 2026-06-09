export type ContainerStatus = 'import' | 'export' | 'transit' | 'empty';

export type ContainerType = '20GP' | '40GP' | '40HQ';

export interface YardPosition {
  col: number;
  row: number;
  tier: number;
}

export interface Container {
  id: string;
  containerNo: string;
  type: ContainerType;
  status: ContainerStatus;
  owner: string;
  arrivalDate: Date;
  etaDeparture: Date;
  position: YardPosition;
}

export interface YardCell {
  col: number;
  row: number;
  containers: Container[];
}

export interface YardStatistics {
  totalContainers: number;
  totalCapacity: number;
  occupancyRate: number;
  averageHeight: number;
  statusCounts: Record<ContainerStatus, number>;
  columnOccupancy: number[];
  departingSoon: Container[];
}

export interface HeatmapCell {
  col: number;
  row: number;
  height: number;
}
