// Mirrors ShipmentTracker.Core/Enums/OrderStatus.cs — persisted/serialized as string
// (OrderDto.Status has JsonStringEnumConverter).
export type OrderStatus = "Pending" | "Confirmed" | "Converted" | "Cancelled";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  Pending: "Pendiente",
  Confirmed: "Confirmada",
  Converted: "Convertida",
  Cancelled: "Cancelada",
};

export const ORDER_STATUS_OPTIONS: Array<{ value: OrderStatus; label: string }> = [
  { value: "Pending", label: ORDER_STATUS_LABEL.Pending },
  { value: "Confirmed", label: ORDER_STATUS_LABEL.Confirmed },
  { value: "Converted", label: ORDER_STATUS_LABEL.Converted },
  { value: "Cancelled", label: ORDER_STATUS_LABEL.Cancelled },
];

// Mirrors ShipmentTracker.Core/Enums/ServiceType.cs — string-serialized.
export type ServiceType = "Standard" | "Express" | "Economy";

export const SERVICE_TYPE_LABEL: Record<ServiceType, string> = {
  Standard: "Estándar",
  Express: "Exprés",
  Economy: "Económico",
};

export const SERVICE_TYPE_OPTIONS: Array<{ value: ServiceType; label: string }> = [
  { value: "Standard", label: SERVICE_TYPE_LABEL.Standard },
  { value: "Express", label: SERVICE_TYPE_LABEL.Express },
  { value: "Economy", label: SERVICE_TYPE_LABEL.Economy },
];

// Mirrors ShipmentTracker.Core/Enums/PickupType.cs — string-serialized.
export type PickupType = "HomePickup" | "DropOff";

export const PICKUP_TYPE_LABEL: Record<PickupType, string> = {
  HomePickup: "Recolección a domicilio",
  DropOff: "Entrega en sucursal",
};

export const PICKUP_TYPE_OPTIONS: Array<{ value: PickupType; label: string }> = [
  { value: "HomePickup", label: PICKUP_TYPE_LABEL.HomePickup },
  { value: "DropOff", label: PICKUP_TYPE_LABEL.DropOff },
];

// Mirrors ShipmentTracker.Core/DTOs/Orders/OrderDto.cs
export interface OrderDto {
  id: number;
  orderNumber: string;
  customerId: number;
  originBranchId: number | null;
  // Resuelto por el backend a partir de originBranchId (OrderService.ResolveBranchNameAsync) —
  // null cuando originBranchId es null, o cuando la sucursal referenciada ya no existe.
  originBranchName: string | null;
  status: OrderStatus;
  serviceType: ServiceType;
  pickupType: PickupType;
  pickupAddress: string | null;
  pickupScheduledAt: string | null;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  recipientCity: string;
  recipientState: string;
  recipientZipCode: string;
  declaredWeightKg: number;
  declaredWidthCm: number;
  declaredHeightCm: number;
  declaredLengthCm: number;
  quotedPrice: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string | null;
  // Calculados bajo demanda por el backend a partir de los Shipments asociados a esta orden — no
  // son valores persistidos. shipmentsCount es 0 y isFulfilled es false para una orden que nunca
  // se convirtió. Ver specs/009-order-multi-shipments/data-model.md.
  shipmentsCount: number;
  isFulfilled: boolean;
}

// Mirrors ShipmentTracker.Core/DTOs/Orders/CreateOrderDto.cs
export interface CreateOrderDto {
  customerId: number;
  originBranchId: number | null;
  serviceType: ServiceType | null;
  pickupType: PickupType | null;
  pickupAddress: string | null;
  pickupScheduledAt: string | null;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  recipientCity: string;
  recipientState: string;
  recipientZipCode: string;
  declaredWeightKg: number;
  declaredWidthCm: number;
  declaredHeightCm: number;
  declaredLengthCm: number;
  quotedPrice: number;
  notes: string | null;
}

// Mirrors ShipmentTracker.Core/DTOs/Orders/UpdateOrderDto.cs — identical to CreateOrderDto minus
// customerId; ownership is fixed at creation and never sent on update.
export interface UpdateOrderDto {
  originBranchId: number | null;
  serviceType: ServiceType | null;
  pickupType: PickupType | null;
  pickupAddress: string | null;
  pickupScheduledAt: string | null;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  recipientCity: string;
  recipientState: string;
  recipientZipCode: string;
  declaredWeightKg: number;
  declaredWidthCm: number;
  declaredHeightCm: number;
  declaredLengthCm: number;
  quotedPrice: number;
  notes: string | null;
}

// Mirrors ShipmentTracker.Core/DTOs/Orders/ConvertOrderResultDto.cs
export interface ConvertOrderResultDto {
  shipmentId: number;
  trackingNumber: string;
}

/** Shape of `OrderForm`'s controlled inputs — every numeric/date field held as a string until
 * validated and parsed on submit. */
export interface OrderFormValues {
  customerId: number | null;
  originBranchId: number | null;
  serviceType: ServiceType | null;
  pickupType: PickupType | null;
  pickupAddress: string;
  pickupScheduledAt: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  recipientCity: string;
  recipientState: string;
  recipientZipCode: string;
  declaredWeightKg: string;
  declaredWidthCm: string;
  declaredHeightCm: string;
  declaredLengthCm: string;
  quotedPrice: string;
  notes: string;
}

/** Client-side structural validation only — mirrors CreateOrderDtoValidator.cs/
 * UpdateOrderDtoValidator.cs exactly (required fields, numeric ranges, HomePickup/DropOff
 * consistency). Existence/active-status checks against Customer/Branch stay server-only
 * (research.md Decision 3). Returns an empty array when the form is submittable. */
export function validateOrderForm(values: OrderFormValues): string[] {
  const errors: string[] = [];

  if (!values.serviceType) errors.push("El tipo de servicio es obligatorio.");
  if (!values.pickupType) errors.push("El tipo de recolección es obligatorio.");

  if (!values.recipientName.trim()) errors.push("El nombre del destinatario es obligatorio.");
  if (!values.recipientPhone.trim()) errors.push("El teléfono del destinatario es obligatorio.");
  if (!values.recipientAddress.trim()) errors.push("La dirección del destinatario es obligatoria.");
  if (!values.recipientCity.trim()) errors.push("La ciudad del destinatario es obligatoria.");
  if (!values.recipientState.trim()) errors.push("El estado del destinatario es obligatorio.");
  if (!values.recipientZipCode.trim()) {
    errors.push("El código postal del destinatario es obligatorio.");
  }

  const weight = Number(values.declaredWeightKg);
  if (!values.declaredWeightKg.trim() || Number.isNaN(weight) || weight <= 0) {
    errors.push("El peso declarado debe ser mayor a cero.");
  }

  const width = Number(values.declaredWidthCm);
  if (!values.declaredWidthCm.trim() || Number.isNaN(width) || width <= 0) {
    errors.push("El ancho declarado debe ser mayor a cero.");
  }

  const height = Number(values.declaredHeightCm);
  if (!values.declaredHeightCm.trim() || Number.isNaN(height) || height <= 0) {
    errors.push("El alto declarado debe ser mayor a cero.");
  }

  const length = Number(values.declaredLengthCm);
  if (!values.declaredLengthCm.trim() || Number.isNaN(length) || length <= 0) {
    errors.push("El largo declarado debe ser mayor a cero.");
  }

  const price = Number(values.quotedPrice);
  if (!values.quotedPrice.trim() || Number.isNaN(price) || price < 0) {
    errors.push("El precio cotizado no puede ser negativo.");
  }

  if (values.pickupType === "HomePickup") {
    if (!values.pickupAddress.trim()) {
      errors.push("La dirección de recolección es obligatoria para recolección a domicilio.");
    }
    if (!values.pickupScheduledAt.trim()) {
      errors.push("La fecha y hora de recolección son obligatorias para recolección a domicilio.");
    } else if (new Date(values.pickupScheduledAt).getTime() <= Date.now()) {
      errors.push("La fecha y hora de recolección deben ser futuras.");
    }
    if (values.originBranchId !== null) {
      errors.push("No debe indicarse una sucursal de origen para recolección a domicilio.");
    }
  }

  if (values.pickupType === "DropOff") {
    if (values.originBranchId === null) {
      errors.push("La sucursal de origen es obligatoria para entrega en sucursal.");
    }
    if (values.pickupAddress.trim()) {
      errors.push("No debe indicarse una dirección de recolección para entrega en sucursal.");
    }
    if (values.pickupScheduledAt.trim()) {
      errors.push("No debe indicarse una fecha de recolección para entrega en sucursal.");
    }
  }

  return errors;
}
