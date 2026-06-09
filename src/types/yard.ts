export type ContainerStatus = "import" | "export" | "transit" | "empty";
export type ContainerType = "20GP" | "40GP" | "40HQ";

export interface Container {
  id: string;
  type: ContainerType;
  status: ContainerStatus;
  owner: string;
  arrivalDate: string;
  departureDate: string;
  col: number;
  row: number;
  tier: number;
}

export const YARD = {
  cols: 10,
  rows: 20,
  tiers: 5,
};

export const STATUS_COLORS: Record<ContainerStatus, number> = {
  import: 0x2d7dff,
  export: 0xe63946,
  transit: 0xffd84d,
  empty: 0x8a99b3,
};

export const STATUS_LABEL: Record<ContainerStatus, string> = {
  import: "进口箱",
  export: "出口箱",
  transit: "中转箱",
  empty: "空箱",
};
