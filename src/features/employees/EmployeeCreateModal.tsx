import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { BranchDto } from "../../types/branch";
import type { CreateEmployeeDto } from "../../types/employee";
import { getBranches } from "../../services/branchService";
import { createEmployee } from "../../services/employeeService";
import { ApiError } from "../../services/apiClient";
import { EmployeeForm } from "./EmployeeForm";

type EmployeeCreateModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
};

export function EmployeeCreateModal({
  isOpen,
  onClose,
  onCreated,
}: EmployeeCreateModalProps) {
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

  const handleSubmit = async (dto: CreateEmployeeDto) => {
    try {
      setIsSaving(true);
      setErrorMessage(null);
      await createEmployee(dto);
      onCreated();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al crear el empleado.",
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
              Nuevo empleado
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Captura los datos del empleado y asígnalo a una sucursal.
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
          <EmployeeForm
            mode="create"
            branches={branches}
            initialValues={{
              firstName: "",
              lastName: "",
              email: "",
              phone: "",
              branchId: null,
              role: null,
              employeeNumber: "",
              hireDate: "",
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
