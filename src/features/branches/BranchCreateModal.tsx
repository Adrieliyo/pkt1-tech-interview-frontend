import { useState } from "react";
import { X } from "lucide-react";
import type { CreateBranchDto } from "../../types/branch";
import { buildEmptyWeeklySchedule } from "../../types/branch";
import { createBranch } from "../../services/branchService";
import { ApiError } from "../../services/apiClient";
import { BranchForm } from "./BranchForm";

type BranchCreateModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
};

export function BranchCreateModal({
  isOpen,
  onClose,
  onCreated,
}: BranchCreateModalProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (dto: CreateBranchDto) => {
    try {
      setIsSaving(true);
      setErrorMessage(null);
      await createBranch(dto);
      onCreated();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al crear la sucursal.",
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
              Nueva sucursal
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Captura los datos de la sucursal y su horario semanal completo.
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
          <BranchForm
            mode="create"
            initialValues={{
              name: "",
              type: null,
              address: "",
              city: "",
              state: "",
              zipCode: "",
              phone: "",
              latitude: "",
              longitude: "",
              schedule: buildEmptyWeeklySchedule(),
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
