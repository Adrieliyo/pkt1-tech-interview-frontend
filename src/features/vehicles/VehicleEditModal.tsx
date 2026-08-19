import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { BranchDto } from "../../types/branch";
import type { CreateVehicleDto, VehicleDto } from "../../types/vehicle";
import { getBranches } from "../../services/branchService";
import { updateVehicle } from "../../services/vehicleService";
import { ApiError } from "../../services/apiClient";
import { VehicleForm } from "./VehicleForm";

type VehicleEditModalProps = {
  isOpen: boolean;
  vehicle: VehicleDto | null;
  onClose: () => void;
  onSaved: () => void;
};

export function VehicleEditModal({
  isOpen,
  vehicle,
  onClose,
  onSaved,
}: VehicleEditModalProps) {
  const [branches, setBranches] = useState<BranchDto[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    getBranches(true, undefined, 1, 50)
      .then((result) => setBranches(result.items))
      .catch(() => setBranches([]));
  }, [isOpen]);

  if (!isOpen || !vehicle) return null;

  const handleSubmit = async (dto: CreateVehicleDto) => {
    try {
      setIsSaving(true);
      setSaveError(null);
      await updateVehicle(vehicle.id, { ...dto, isActive: vehicle.isActive });
      onSaved();
    } catch (err) {
      setSaveError(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al guardar el vehículo.",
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
              Editar vehículo
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Actualiza los datos de {vehicle.plate}.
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
          <VehicleForm
            key={vehicle.id}
            mode="edit"
            branches={branches}
            initialValues={{
              plate: vehicle.plate,
              type: vehicle.type,
              brand: vehicle.brand,
              model: vehicle.model,
              year: String(vehicle.year),
              maxWeightKg: String(vehicle.maxWeightKg),
              branchId: vehicle.branchId,
            }}
            isSaving={isSaving}
            errorMessage={saveError}
            onSubmit={handleSubmit}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
}
