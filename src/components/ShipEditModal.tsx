import type { ShipmentDto, ShipmentStatus } from "../types/shipment";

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

const shipmentStatusLabel: Record<ShipmentStatus, string> = {
  0: "Recolectado",
  1: "En tránsito",
  2: "Entregado",
  3: "Cancelado",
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
            className="rounded-lg px-3 py-2 text-sm text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            Cerrar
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
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            >
              <option value={0}>{shipmentStatusLabel[0]}</option>
              <option value={1}>{shipmentStatusLabel[1]}</option>
              <option value={2}>{shipmentStatusLabel[2]}</option>
              <option value={3}>{shipmentStatusLabel[3]}</option>
            </select>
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
              disabled={isSaving}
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
