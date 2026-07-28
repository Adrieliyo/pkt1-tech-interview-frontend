export type ShipmentStatus =
  | "Created"
  | "InTransit"
  | "Delivered"
  | "Cancelled";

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
