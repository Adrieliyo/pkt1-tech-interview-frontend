export type ShipmentStatus = 0 | 1 | 2 | 3;

export interface ShipmentDto {
  id: number;
  trackingNumber: string;
  recipient: string;
  status: ShipmentStatus;
  createdAt: string;
  deliveredAt?: string | null;
}

export interface CreateShipmentDto {
  recipient: string;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}
