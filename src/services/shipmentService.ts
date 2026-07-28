import type {
  ShipmentDto,
  CreateShipmentDto,
  ShipmentStatus,
} from "../types/shipment";

const API_BASE_URL = "https://localhost:7156/api/shipment";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function getErrorMessage(response: Response): Promise<string> {
  const defaultMessage = "Error inesperado al procesar la solicitud";

  try {
    const data = await response.json();

    return (
      data?.detail ||
      data?.title ||
      data?.message ||
      data?.errors?.NewStatus?.[0] ||
      data?.errors?.Status?.[0] ||
      data?.errors?.[0] ||
      defaultMessage
    );
  } catch {
    try {
      const text = await response.text();
      return text || defaultMessage;
    } catch {
      return defaultMessage;
    }
  }
}

export const getShipments = async (
  status?: ShipmentStatus,
): Promise<ShipmentDto[]> => {
  const url =
    status !== undefined ? `${API_BASE_URL}?status=${status}` : API_BASE_URL;

  const response = await fetch(url);
  if (!response.ok) {
    throw new ApiError("Error al obtener los envíos", response.status);
  }

  return response.json();
};

export const getShipmentByTrackingNumber = async (
  trackingNumber: string,
): Promise<ShipmentDto> => {
  const response = await fetch(`${API_BASE_URL}/${trackingNumber}`);
  if (!response.ok) {
    const message = await getErrorMessage(response);
    throw new ApiError(message, response.status);
  }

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

  if (!response.ok) {
    const message = await getErrorMessage(response);
    throw new ApiError(message, response.status);
  }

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

  if (!response.ok) {
    const message = await getErrorMessage(response);
    throw new ApiError(message, response.status);
  }
};
