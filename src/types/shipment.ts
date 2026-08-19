// Numeric values match the backend's ShipmentStatus enum declaration order exactly
// (ShipmentTracker.Core/Enums/ShipmentStatus.cs), since ShipmentDto.Status is NOT annotated
// with a JsonStringEnumConverter and therefore serializes as a plain integer:
// Collected=0, InTransit=1, OutForDelivery=2, Delivered=3, Cancelled=4.
export type ShipmentStatus = 0 | 1 | 2 | 3 | 4;

export interface ShipmentDto {
  id: number;
  trackingNumber: string;
  recipient: string;
  status: ShipmentStatus;
  createdAt: string;
  deliveredAt?: string | null;
  // Order that generated this shipment via ConvertToShipmentAsync. Null for shipments created
  // directly via POST /api/shipment (no order involved).
  orderId: number | null;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export const SHIPMENT_STATUS_LABEL: Record<ShipmentStatus, string> = {
  0: "Recolectado",
  1: "En tránsito",
  2: "En reparto",
  3: "Entregado",
  4: "Cancelado",
};

export const SHIPMENT_STATUS_OPTIONS: Array<{
  value: ShipmentStatus;
  label: string;
}> = [
  { value: 0, label: SHIPMENT_STATUS_LABEL[0] },
  { value: 1, label: SHIPMENT_STATUS_LABEL[1] },
  { value: 2, label: SHIPMENT_STATUS_LABEL[2] },
  { value: 3, label: SHIPMENT_STATUS_LABEL[3] },
  { value: 4, label: SHIPMENT_STATUS_LABEL[4] },
];

/**
 * Mirrors the backend's transition rules exactly
 * (ShipmentTracker.Services/Validators/Shipments/ShipmentTransitionValidator.cs) so the UI only
 * ever offers transitions the API will actually accept. Delivered/Cancelled are terminal.
 */
export function getValidNextStatuses(current: ShipmentStatus): ShipmentStatus[] {
  switch (current) {
    case 0: // Collected
      return [1, 4]; // -> InTransit, Cancelled
    case 1: // InTransit
      return [2, 3, 4]; // -> OutForDelivery, Delivered, Cancelled
    case 2: // OutForDelivery
      return [3, 4]; // -> Delivered, Cancelled
    case 3: // Delivered
    case 4: // Cancelled
      return [];
    default:
      return [];
  }
}

// String-keyed variant: ShipmentEventDto.statusSnapshot IS annotated with a
// JsonStringEnumConverter on the backend, so it arrives as the enum member's name, not a number.
export type ShipmentStatusName =
  | "Collected"
  | "InTransit"
  | "OutForDelivery"
  | "Delivered"
  | "Cancelled";

export const SHIPMENT_STATUS_NAME_LABEL: Record<ShipmentStatusName, string> = {
  Collected: SHIPMENT_STATUS_LABEL[0],
  InTransit: SHIPMENT_STATUS_LABEL[1],
  OutForDelivery: SHIPMENT_STATUS_LABEL[2],
  Delivered: SHIPMENT_STATUS_LABEL[3],
  Cancelled: SHIPMENT_STATUS_LABEL[4],
};

// Reverse of the numeric enum above — used to reconcile a shipment's local status after an
// action that only returns a string status name (e.g. a ShipmentEventDto.statusSnapshot).
export const SHIPMENT_STATUS_NAME_TO_VALUE: Record<
  ShipmentStatusName,
  ShipmentStatus
> = {
  Collected: 0,
  InTransit: 1,
  OutForDelivery: 2,
  Delivered: 3,
  Cancelled: 4,
};
