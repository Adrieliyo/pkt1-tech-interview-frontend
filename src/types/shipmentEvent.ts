import type { ShipmentStatusName } from "./shipment";
import type { Role } from "./auth";

// Mirrors ShipmentTracker.Core/Enums/ShipmentEventType.cs — persisted/serialized as string.
export type ShipmentEventType =
  | "OrderConverted"
  | "OutForDelivery"
  | "DeliveryAttempted"
  | "ReceivedAtBranch"
  | "DepartedFromBranch"
  | "InTransit";

export const SHIPMENT_EVENT_TYPE_LABEL: Record<ShipmentEventType, string> = {
  OrderConverted: "Generado desde orden",
  OutForDelivery: "Salió a reparto",
  DeliveryAttempted: "Intento de entrega",
  ReceivedAtBranch: "Recibido en sucursal",
  DepartedFromBranch: "Salió de sucursal",
  InTransit: "En tránsito",
};

// Mirrors ShipmentTracker.Core/Enums/DeliveryFailureReason.cs
export type DeliveryFailureReason =
  | "NoOneHome"
  | "WrongAddress"
  | "Refused"
  | "AccessDenied"
  | "Other";

export const DELIVERY_FAILURE_REASON_LABEL: Record<DeliveryFailureReason, string> = {
  NoOneHome: "No había nadie para recibir el envío",
  WrongAddress: "Dirección incorrecta o no localizada",
  Refused: "El destinatario rechazó el envío",
  AccessDenied: "No se pudo acceder al domicilio",
  Other: "Otro motivo",
};

// Mirrors ShipmentTracker.Core/DTOs/ShipmentEvents/DeliveryAttemptDetailDto.cs
export interface DeliveryAttemptDetailDto {
  attemptNumber: number;
  failureReason: DeliveryFailureReason;
  nextAttemptAt: string | null;
}

// Mirrors ShipmentTracker.Core/DTOs/ShipmentEvents/ShipmentEventDto.cs (operational view)
export interface ShipmentEventDto {
  id: number;
  shipmentId: number;
  eventType: ShipmentEventType;
  statusSnapshot: ShipmentStatusName;
  employeeId: number | null;
  locationLabel: string | null;
  notes: string | null;
  occurredAt: string;
  createdAt: string;
  deliveryAttempt: DeliveryAttemptDetailDto | null;
}

// The generic register-event endpoint (POST /api/shipments/{id}/events) rejects OrderConverted
// (internal-only, written by order conversion) and DeliveryAttempted (its own dedicated endpoint)
// — see ShipmentTracker.Services/Validators/ShipmentEvents/RegisterEventDtoValidator.cs.
export type RegisterableEventType = Extract<
  ShipmentEventType,
  "OutForDelivery" | "ReceivedAtBranch" | "DepartedFromBranch" | "InTransit"
>;

// Mirrors ShipmentTracker.Core/DTOs/ShipmentEvents/RegisterEventDto.cs
export interface RegisterEventDto {
  eventType: RegisterableEventType;
  employeeId: number | null;
  locationLabel: string | null;
  notes: string | null;
  occurredAt: string;
}

/**
 * Mirrors ShipmentEventService.WarehouseStaffAllowedTypes / RegisterEventAsync's role gate:
 * WarehouseStaff can only register the three warehouse event types, never OutForDelivery.
 * All other roles that can reach this screen (BranchManager, Operator, SuperAdmin) may register
 * any of the four registerable types.
 */
export function getRegisterableEventTypes(role: Role): RegisterableEventType[] {
  if (role === "WarehouseStaff") {
    return ["ReceivedAtBranch", "DepartedFromBranch", "InTransit"];
  }

  return ["OutForDelivery", "ReceivedAtBranch", "DepartedFromBranch", "InTransit"];
}
