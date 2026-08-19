import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { BranchDto } from "../../types/branch";
import type { CreateVehicleDto } from "../../types/vehicle";
import { getBranches } from "../../services/branchService";
import { createVehicle } from "../../services/vehicleService";
import { ApiError } from "../../services/apiClient";
import { VehicleForm } from "./VehicleForm";

type VehicleCreateModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
};

export function VehicleCreateModal({
  isOpen,
  onClose,
  onCreated,
}: VehicleCreateModalProps) {
  const [branches, setBranches] = useState<BranchDto[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    getBranches(true, undefined, 1, 50)
      .then((result) => setBranches(result.items))
      .catch(() => setBranches([]));
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (dto: CreateVehicleDto) => {
    try {
      setIsSaving(true);
      setErrorMessage(null);
      await createVehicle(dto);
      onCreated();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al registrar el vehículo.",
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
              Nuevo vehículo
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Captura los datos del vehículo y asígnalo a una sucursal.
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
            mode="create"
            branches={branches}
            initialValues={{
              plate: "",
              type: null,
              brand: "",
              model: "",
              year: "",
              maxWeightKg: "",
              branchId: null,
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
