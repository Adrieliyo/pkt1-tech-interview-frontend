import { useState } from "react";
import { X } from "lucide-react";
import { updateOrder } from "../../services/orderService";
import { customerNameLabel, useCustomerName } from "../../hooks/useCustomerNames";
import { ApiError } from "../../services/apiClient";
import type { OrderDto, OrderFormValues, UpdateOrderDto } from "../../types/order";
import { OrderForm } from "./OrderForm";

type OrderEditModalProps = {
  isOpen: boolean;
  order: OrderDto | null;
  onClose: () => void;
  onUpdated: () => void;
};

function toUpdateOrderDto(values: OrderFormValues): UpdateOrderDto {
  return {
    originBranchId: values.originBranchId,
    serviceType: values.serviceType,
    pickupType: values.pickupType,
    pickupAddress: values.pickupType === "HomePickup" ? values.pickupAddress.trim() : null,
    pickupScheduledAt:
      values.pickupType === "HomePickup"
        ? new Date(values.pickupScheduledAt).toISOString()
        : null,
    recipientName: values.recipientName.trim(),
    recipientPhone: values.recipientPhone.trim(),
    recipientAddress: values.recipientAddress.trim(),
    recipientCity: values.recipientCity.trim(),
    recipientState: values.recipientState.trim(),
    recipientZipCode: values.recipientZipCode.trim(),
    declaredWeightKg: Number(values.declaredWeightKg),
    declaredWidthCm: Number(values.declaredWidthCm),
    declaredHeightCm: Number(values.declaredHeightCm),
    declaredLengthCm: Number(values.declaredLengthCm),
    quotedPrice: Number(values.quotedPrice),
    notes: values.notes.trim() || null,
  };
}

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function OrderEditModal({ isOpen, order, onClose, onUpdated }: OrderEditModalProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const customerNameState = useCustomerName(isOpen ? (order?.customerId ?? null) : null);

  if (!isOpen || !order) return null;

  const handleSubmit = async (values: OrderFormValues) => {
    try {
      setIsSaving(true);
      setErrorMessage(null);
      await updateOrder(order.id, toUpdateOrderDto(values));
      onUpdated();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al actualizar la orden.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Editar orden
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Actualiza los datos de la orden. El cliente no puede cambiarse.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-6">
          <OrderForm
            key={order.id}
            mode="edit"
            fixedCustomerLabel={customerNameLabel(customerNameState)}
            initialValues={{
              customerId: order.customerId,
              originBranchId: order.originBranchId,
              serviceType: order.serviceType,
              pickupType: order.pickupType,
              pickupAddress: order.pickupAddress ?? "",
              pickupScheduledAt: toDatetimeLocalValue(order.pickupScheduledAt),
              recipientName: order.recipientName,
              recipientPhone: order.recipientPhone,
              recipientAddress: order.recipientAddress,
              recipientCity: order.recipientCity,
              recipientState: order.recipientState,
              recipientZipCode: order.recipientZipCode,
              declaredWeightKg: String(order.declaredWeightKg),
              declaredWidthCm: String(order.declaredWidthCm),
              declaredHeightCm: String(order.declaredHeightCm),
              declaredLengthCm: String(order.declaredLengthCm),
              quotedPrice: String(order.quotedPrice),
              notes: order.notes ?? "",
            }}
            isSaving={isSaving}
            errorMessage={errorMessage}
            onSubmit={handleSubmit}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
}
