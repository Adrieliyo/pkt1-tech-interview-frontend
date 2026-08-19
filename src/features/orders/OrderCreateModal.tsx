import { useState } from "react";
import { X } from "lucide-react";
import { createOrder } from "../../services/orderService";
import { ApiError } from "../../services/apiClient";
import type { CreateOrderDto, OrderFormValues } from "../../types/order";
import { OrderForm } from "./OrderForm";

type OrderCreateModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
};

function toCreateOrderDto(values: OrderFormValues): CreateOrderDto {
  return {
    customerId: values.customerId as number,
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

export function OrderCreateModal({ isOpen, onClose, onCreated }: OrderCreateModalProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (values: OrderFormValues) => {
    try {
      setIsSaving(true);
      setErrorMessage(null);
      await createOrder(toCreateOrderDto(values));
      onCreated();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al registrar la orden.",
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
            <h2 className="text-xl font-semibold text-slate-900">Nueva orden</h2>
            <p className="mt-1 text-sm text-slate-500">
              Captura los datos de la orden de envío.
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
            mode="create"
            initialValues={{
              customerId: null,
              originBranchId: null,
              serviceType: null,
              pickupType: null,
              pickupAddress: "",
              pickupScheduledAt: "",
              recipientName: "",
              recipientPhone: "",
              recipientAddress: "",
              recipientCity: "",
              recipientState: "",
              recipientZipCode: "",
              declaredWeightKg: "",
              declaredWidthCm: "",
              declaredHeightCm: "",
              declaredLengthCm: "",
              quotedPrice: "",
              notes: "",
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
