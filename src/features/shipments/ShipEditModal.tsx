import { X } from "lucide-react";
import type { ShipmentDto, ShipmentStatus } from "../../types/shipment";
import { SHIPMENT_STATUS_LABEL, getValidNextStatuses } from "../../types/shipment";

type ShipEditModalProps = {
  isOpen: boolean;
  shipment: ShipmentDto | null;
  statusValue: ShipmentStatus;
  isSaving?: boolean;
  errorMessage?: string | null;
  onStatusChange: (status: ShipmentStatus) => void;
  onClose: () => void;
  onSave: () => void;
};

export function ShipEditModal({
  isOpen,
  shipment,
  statusValue,
  isSaving = false,
  errorMessage,
  onStatusChange,
  onClose,
  onSave,
}: ShipEditModalProps) {
  if (!isOpen || !shipment) return null;

  const validNextStatuses = getValidNextStatuses(shipment.status);
  const isTerminal = validNextStatuses.length === 0;
  const selectableStatuses = [shipment.status, ...validNextStatuses];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Editar envío
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Actualiza el estado del envío seleccionado.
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

        <div className="mt-6 space-y-4">
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Guía</p>
            <p className="text-base font-medium text-slate-900">
              {shipment.trackingNumber}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Destinatario</p>
            <p className="text-base font-medium text-slate-900">
              {shipment.recipient}
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Nuevo estado
            </label>
            <select
              value={statusValue}
              onChange={(e) =>
                onStatusChange(Number(e.target.value) as ShipmentStatus)
              }
              disabled={isTerminal}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
            >
              {selectableStatuses.map((status) => (
                <option key={status} value={status}>
                  {SHIPMENT_STATUS_LABEL[status]}
                </option>
              ))}
            </select>
            {isTerminal ? (
              <p className="mt-2 text-xs text-slate-500">
                Este envío está en un estado final (
                {SHIPMENT_STATUS_LABEL[shipment.status]}) y ya no puede
                cambiar de estado.
              </p>
            ) : null}
          </div>

          {errorMessage ? (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMessage}
            </p>
          ) : null}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={onSave}
              disabled={isSaving || isTerminal}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
