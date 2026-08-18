import type {
  ShipmentDto,
  CreateShipmentDto,
  ShipmentStatus,
  PagedResult,
} from "../types/shipment";

const API_ROOT = import.meta.env.VITE_API_BASE_URL;

if (!API_ROOT) {
  throw new Error(
    "VITE_API_BASE_URL no está definida. Configura esta variable en tu archivo .env",
  );
}

const API_BASE_URL = `${API_ROOT.replace(/\/$/, "")}/shipment`;

export const DEFAULT_PAGE_SIZE = 5;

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
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<PagedResult<ShipmentDto>> => {
  const params = new URLSearchParams();
  if (status !== undefined) params.set("status", String(status));
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  const response = await fetch(`${API_BASE_URL}?${params.toString()}`);
  if (!response.ok) {
    const message = await getErrorMessage(response);
    throw new ApiError(message, response.status);
  }

  const items: ShipmentDto[] = await response.json();

  return {
    items,
    page: Number(response.headers.get("X-Page")) || page,
    pageSize: Number(response.headers.get("X-Page-Size")) || pageSize,
    totalCount: Number(response.headers.get("X-Total-Count")) || items.length,
  };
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
