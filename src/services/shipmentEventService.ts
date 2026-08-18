import type { RegisterEventDto, ShipmentEventDto } from "../types/shipmentEvent";
import { API_BASE_URL as API_ROOT, ApiError, throwIfNotOk } from "./apiClient";

// Note: this backend controller is mounted at /api/shipments (plural), unlike
// /api/shipment (singular) used by shipmentService.ts — this is the real backend route,
// not a typo (ShipmentTracker.Web/Controllers/ShipmentEventController.cs).
const API_BASE_URL = `${API_ROOT}/shipments`;

export { ApiError };

export const getEventsByShipment = async (
  shipmentId: number,
): Promise<ShipmentEventDto[]> => {
  const response = await fetch(`${API_BASE_URL}/${shipmentId}/events`, {
    credentials: "include",
  });

  await throwIfNotOk(response);

  return response.json();
};

export const registerEvent = async (
  shipmentId: number,
  dto: RegisterEventDto,
): Promise<ShipmentEventDto> => {
  const response = await fetch(`${API_BASE_URL}/${shipmentId}/events`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });

  await throwIfNotOk(response);

  return response.json();
};
