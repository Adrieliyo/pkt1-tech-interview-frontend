import { useState } from "react";
import { X } from "lucide-react";
import type { BranchDto, CreateBranchDto } from "../../types/branch";
import { toScheduleInput } from "../../types/branch";
import { updateBranch } from "../../services/branchService";
import { ApiError } from "../../services/apiClient";
import { BranchForm } from "./BranchForm";

type BranchEditModalProps = {
  isOpen: boolean;
  branch: BranchDto | null;
  onClose: () => void;
  onSaved: () => void;
};

export function BranchEditModal({
  isOpen,
  branch,
  onClose,
  onSaved,
}: BranchEditModalProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  if (!isOpen || !branch) return null;

  const handleSubmit = async (dto: CreateBranchDto) => {
    try {
      setIsSaving(true);
      setSaveError(null);
      await updateBranch(branch.id, { ...dto, isActive: branch.isActive });
      onSaved();
    } catch (err) {
      setSaveError(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al guardar la sucursal.",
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
              Editar sucursal
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Actualiza los datos de {branch.name} y su horario semanal.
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
            key={branch.id}
            mode="edit"
            initialValues={{
              name: branch.name,
              type: branch.type,
              address: branch.address,
              city: branch.city,
              state: branch.state,
              zipCode: branch.zipCode,
              phone: branch.phone ?? "",
              latitude:
                branch.latitude !== null ? String(branch.latitude) : "",
              longitude:
                branch.longitude !== null ? String(branch.longitude) : "",
              schedule: toScheduleInput(branch.schedule),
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
