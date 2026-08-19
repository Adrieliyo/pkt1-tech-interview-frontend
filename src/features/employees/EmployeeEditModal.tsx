import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { BranchDto } from "../../types/branch";
import type { CreateEmployeeDto, EmployeeDto } from "../../types/employee";
import { getBranches } from "../../services/branchService";
import { updateEmployee } from "../../services/employeeService";
import { ApiError } from "../../services/apiClient";
import { EmployeeForm } from "./EmployeeForm";

type EmployeeEditModalProps = {
  isOpen: boolean;
  employee: EmployeeDto | null;
  onClose: () => void;
  onSaved: () => void;
};

export function EmployeeEditModal({
  isOpen,
  employee,
  onClose,
  onSaved,
}: EmployeeEditModalProps) {
  const [branches, setBranches] = useState<BranchDto[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    getBranches(true, undefined, 1, 50)
      .then((result) => setBranches(result.items))
      .catch(() => setBranches([]));
  }, [isOpen]);

  if (!isOpen || !employee) return null;

  const handleSubmit = async (dto: CreateEmployeeDto) => {
    try {
      setIsSaving(true);
      setSaveError(null);
      await updateEmployee(employee.id, { ...dto, isActive: employee.isActive });
      onSaved();
    } catch (err) {
      setSaveError(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al guardar el empleado.",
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
              Editar empleado
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Actualiza los datos de {employee.firstName} {employee.lastName}.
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
            key={employee.id}
            mode="edit"
            branches={branches}
            initialValues={{
              firstName: employee.firstName,
              lastName: employee.lastName,
              email: employee.email,
              phone: employee.phone ?? "",
              branchId: employee.branchId,
              role: employee.role,
              employeeNumber: employee.employeeNumber,
              hireDate: employee.hireDate,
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
