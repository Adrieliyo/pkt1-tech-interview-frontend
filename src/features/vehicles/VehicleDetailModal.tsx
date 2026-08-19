import { X } from "lucide-react";
import type { VehicleDto } from "../../types/vehicle";
import { VEHICLE_TYPE_LABEL } from "../../types/vehicle";

type VehicleDetailModalProps = {
  isOpen: boolean;
  vehicle: VehicleDto | null;
  branchName: string;
  onClose: () => void;
};

export function VehicleDetailModal({
  isOpen,
  vehicle,
  branchName,
  onClose,
}: VehicleDetailModalProps) {
  if (!isOpen || !vehicle) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              {vehicle.plate}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {VEHICLE_TYPE_LABEL[vehicle.type]} — {branchName}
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

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Marca
            </p>
            <p className="mt-1 text-sm text-slate-700">{vehicle.brand}</p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Modelo
            </p>
            <p className="mt-1 text-sm text-slate-700">{vehicle.model}</p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Año
            </p>
            <p className="mt-1 text-sm text-slate-700">{vehicle.year}</p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Capacidad máxima de carga
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {vehicle.maxWeightKg} kg
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Fecha de creación
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {new Date(vehicle.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
