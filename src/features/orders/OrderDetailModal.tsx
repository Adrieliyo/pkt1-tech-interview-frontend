import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { OrderDto } from "../../types/order";
import {
  ORDER_STATUS_LABEL,
  PICKUP_TYPE_LABEL,
  SERVICE_TYPE_LABEL,
} from "../../types/order";
import type { ShipmentDto } from "../../types/shipment";
import { SHIPMENT_STATUS_LABEL } from "../../types/shipment";
import { getShipmentsByOrder } from "../../services/orderService";
import { customerNameLabel, useCustomerName } from "../../hooks/useCustomerNames";
import { ApiError } from "../../services/apiClient";

type OrderDetailModalProps = {
  isOpen: boolean;
  order: OrderDto | null;
  onClose: () => void;
};

export function OrderDetailModal({ isOpen, order, onClose }: OrderDetailModalProps) {
  const [shipments, setShipments] = useState<ShipmentDto[]>([]);
  const [shipmentsLoading, setShipmentsLoading] = useState(false);
  const [shipmentsError, setShipmentsError] = useState<string | null>(null);

  const orderId = order?.id ?? null;
  const shipmentsCount = order?.shipmentsCount ?? 0;
  const customerNameState = useCustomerName(isOpen ? (order?.customerId ?? null) : null);

  useEffect(() => {
    let cancelled = false;

    async function loadShipments() {
      if (!isOpen || orderId === null || shipmentsCount === 0) {
        if (!cancelled) {
          setShipments([]);
          setShipmentsError(null);
        }
        return;
      }

      try {
        setShipmentsLoading(true);
        setShipmentsError(null);
        const result = await getShipmentsByOrder(orderId, 1, 10);
        if (!cancelled) setShipments(result.items);
      } catch (err) {
        if (!cancelled) {
          setShipmentsError(
            err instanceof ApiError ? err.message : "No se pudieron cargar los envíos.",
          );
        }
      } finally {
        if (!cancelled) setShipmentsLoading(false);
      }
    }

    void loadShipments();

    return () => {
      cancelled = true;
    };
  }, [isOpen, orderId, shipmentsCount]);

  if (!isOpen || !order) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              {order.orderNumber}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {ORDER_STATUS_LABEL[order.status]} — {customerNameLabel(customerNameState)}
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

        <div className="mt-6 max-h-96 space-y-6 overflow-y-auto">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Tipo de servicio
              </p>
              <p className="mt-1 text-sm text-slate-700">
                {SERVICE_TYPE_LABEL[order.serviceType]}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Tipo de recolección
              </p>
              <p className="mt-1 text-sm text-slate-700">
                {PICKUP_TYPE_LABEL[order.pickupType]}
              </p>
            </div>
          </div>

          {order.pickupType === "HomePickup" ? (
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                Recolección a domicilio
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Dirección de recolección
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {order.pickupAddress}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Fecha y hora programada
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {order.pickupScheduledAt
                      ? new Date(order.pickupScheduledAt).toLocaleString()
                      : "—"}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                Entrega en sucursal
              </p>
              <p className="text-sm text-slate-700">
                {order.originBranchId !== null
                  ? `Sucursal #${order.originBranchId}`
                  : "—"}
              </p>
            </div>
          )}

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
              Destinatario
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Nombre
                </p>
                <p className="mt-1 text-sm text-slate-700">{order.recipientName}</p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Teléfono
                </p>
                <p className="mt-1 text-sm text-slate-700">{order.recipientPhone}</p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Dirección
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  {order.recipientAddress}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Ciudad / Estado
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  {order.recipientCity}, {order.recipientState}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Código postal
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  {order.recipientZipCode}
                </p>
              </div>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
              Paquete
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Peso / Dimensiones
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  {order.declaredWeightKg} kg — {order.declaredWidthCm}×
                  {order.declaredHeightCm}×{order.declaredLengthCm} cm
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Precio cotizado
                </p>
                <p className="mt-1 text-sm text-slate-700">{order.quotedPrice}</p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Notas
                </p>
                <p className="mt-1 text-sm text-slate-700">{order.notes || "—"}</p>
              </div>
            </div>
          </div>

          {order.shipmentsCount > 0 ? (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Envíos generados ({order.shipmentsCount})
                </p>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    order.isFulfilled
                      ? "bg-green-100 text-green-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {order.isFulfilled ? "Cumplida" : "Pendiente"}
                </span>
              </div>

              {shipmentsLoading ? (
                <p className="text-sm text-slate-500">Cargando envíos...</p>
              ) : shipmentsError ? (
                <p className="text-sm text-red-600">{shipmentsError}</p>
              ) : (
                <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                  {shipments.map((shipment) => (
                    <li
                      key={shipment.id}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                    >
                      <span className="font-medium text-slate-800">
                        {shipment.trackingNumber}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {SHIPMENT_STATUS_LABEL[shipment.status]}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
