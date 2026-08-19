import { X } from "lucide-react";
import type { EmployeeDto } from "../../types/employee";
import { EMPLOYEE_ROLE_LABEL } from "../../types/employee";

type EmployeeDetailModalProps = {
  isOpen: boolean;
  employee: EmployeeDto | null;
  branchName: string;
  onClose: () => void;
};

export function EmployeeDetailModal({
  isOpen,
  employee,
  branchName,
  onClose,
}: EmployeeDetailModalProps) {
  if (!isOpen || !employee) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              {employee.firstName} {employee.lastName}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {EMPLOYEE_ROLE_LABEL[employee.role]} — {branchName}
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
              Correo electrónico
            </p>
            <p className="mt-1 text-sm text-slate-700">{employee.email}</p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Teléfono
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {employee.phone || "—"}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Número de empleado
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {employee.employeeNumber}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Fecha de contratación
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {new Date(employee.hireDate).toLocaleDateString()}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Fecha de creación
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {new Date(employee.createdAt).toLocaleDateString()}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Cuenta de acceso
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {employee.hasAccount ? "Tiene cuenta" : "Sin cuenta"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
