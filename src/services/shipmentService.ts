// services/shipmentService.ts
// services/shipmentService.ts
import type {
  ShipmentDto,
  CreateShipmentDto,
  ShipmentStatus,
} from "../types/shipment";

const API_BASE_URL = "https://localhost:7156/api/shipment";

export const getShipments = async (
  status?: ShipmentStatus,
): Promise<ShipmentDto[]> => {
  const url = status ? `${API_BASE_URL}?status=${status}` : API_BASE_URL;

  const response = await fetch(url);
  if (!response.ok) throw new Error("Error al obtener los envíos");

  return response.json();
};

export const getShipmentByTrackingNumber = async (
  trackingNumber: string,
): Promise<ShipmentDto> => {
  const response = await fetch(`${API_BASE_URL}/${trackingNumber}`);
  if (!response.ok) throw new Error("Envío no encontrado");

  return response.json();
};

export const createShipment = async (
  data: CreateShipmentDto,
): Promise<ShipmentDto> => {
  const response = await fetch(API_BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) throw new Error("Error al crear el envío");
  return response.json();
};

export const updateShipmentStatus = async (
  trackingNumber: string,
  newStatus: ShipmentStatus,
): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/${trackingNumber}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(newStatus),
  });

  if (!response.ok) throw new Error("Error al actualizar el estado");
};
