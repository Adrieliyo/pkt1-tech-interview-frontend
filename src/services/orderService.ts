import type {
  ConvertOrderResultDto,
  CreateOrderDto,
  OrderDto,
  OrderStatus,
  UpdateOrderDto,
} from "../types/order";
import type { PagedResult, ShipmentDto } from "../types/shipment";
import { API_BASE_URL as API_ROOT, ApiError, throwIfNotOk } from "./apiClient";

const API_BASE_URL = `${API_ROOT}/orders`;

export const DEFAULT_PAGE_SIZE = 5;

export { ApiError };

export const getOrders = async (
  customerId?: number,
  status?: OrderStatus,
  orderNumberContains?: string,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<PagedResult<OrderDto>> => {
  const params = new URLSearchParams();
  if (customerId !== undefined) params.set("customerId", String(customerId));
  if (status) params.set("status", status);
  if (orderNumberContains) params.set("orderNumberContains", orderNumberContains);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  const response = await fetch(`${API_BASE_URL}?${params.toString()}`, {
    credentials: "include",
  });
  await throwIfNotOk(response);

  const items: OrderDto[] = await response.json();

  return {
    items,
    page: Number(response.headers.get("X-Page")) || page,
    pageSize: Number(response.headers.get("X-Page-Size")) || pageSize,
    totalCount: Number(response.headers.get("X-Total-Count")) || items.length,
  };
};

export const getOrderById = async (id: number): Promise<OrderDto> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    credentials: "include",
  });
  await throwIfNotOk(response);
  return response.json();
};

export const getOrderByNumber = async (orderNumber: string): Promise<OrderDto> => {
  const response = await fetch(
    `${API_BASE_URL}/number/${encodeURIComponent(orderNumber)}`,
    { credentials: "include" },
  );
  await throwIfNotOk(response);
  return response.json();
};

export const createOrder = async (dto: CreateOrderDto): Promise<OrderDto> => {
  const response = await fetch(API_BASE_URL, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  await throwIfNotOk(response);
  return response.json();
};

export const updateOrder = async (
  id: number,
  dto: UpdateOrderDto,
): Promise<OrderDto> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  await throwIfNotOk(response);
  return response.json();
};

export const confirmOrder = async (id: number): Promise<OrderDto> => {
  const response = await fetch(`${API_BASE_URL}/${id}/confirm`, {
    method: "POST",
    credentials: "include",
  });
  await throwIfNotOk(response);
  return response.json();
};

export const cancelOrder = async (id: number): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  await throwIfNotOk(response);
};

export const convertOrder = async (id: number): Promise<ConvertOrderResultDto> => {
  const response = await fetch(`${API_BASE_URL}/${id}/convert`, {
    method: "POST",
    credentials: "include",
  });
  await throwIfNotOk(response);
  return response.json();
};

// GET /api/orders/{id}/shipments — envíos generados a partir de una orden (relación 1:N).
export const getShipmentsByOrder = async (
  id: number,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<PagedResult<ShipmentDto>> => {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  const response = await fetch(`${API_BASE_URL}/${id}/shipments?${params.toString()}`, {
    credentials: "include",
  });
  await throwIfNotOk(response);

  const items: ShipmentDto[] = await response.json();

  return {
    items,
    page: Number(response.headers.get("X-Page")) || page,
    pageSize: Number(response.headers.get("X-Page-Size")) || pageSize,
    totalCount: Number(response.headers.get("X-Total-Count")) || items.length,
  };
};
