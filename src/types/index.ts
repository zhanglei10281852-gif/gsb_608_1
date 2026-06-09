export type ContainerStatus = "import" | "export" | "transit" | "empty";
export type ContainerType = "20GP" | "40GP" | "40HQ";

export interface Container {
  id: string;
  type: ContainerType;
  status: ContainerStatus;
  owner: string;
  arrivalDate: string;
  departureDate: string;
  column: number;
  row: number;
  tier: number;
}

export interface YardConfig {
  columns: number;
  rows: number;
  maxTier: number;
  occupancyRate: number;
}

export interface YardSlot {
  column: number;
  row: number;
  tier: number;
  occupied: boolean;
  containerId?: string;
}

export interface AnimationStep {
  type: "move" | "lower" | "grab" | "raise" | "release";
  target: { x: number; y: number; z: number };
  containerId?: string;
}

export interface CraneState {
  isAnimating: boolean;
  relocationCount: number;
  currentStep: string;
  targetContainerId: string | null;
}

export interface ViewPreset {
  name: string;
  position: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
}

export interface Stats {
  totalContainers: number;
  totalCapacity: number;
  occupancyRate: number;
  statusCounts: Record<ContainerStatus, number>;
  columnOccupancy: number[];
  averageHeight: number;
  departingSoon: Container[];
}
