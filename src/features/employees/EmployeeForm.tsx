import { useState } from "react";
import type { BranchDto } from "../../types/branch";
import type { CreateEmployeeDto, EmployeeRole } from "../../types/employee";
import { EMPLOYEE_ROLE_OPTIONS } from "../../types/employee";
import { Select } from "../../components/Select";
import { RequiredMark } from "../../components/RequiredMark";

type EmployeeFormValues = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  branchId: number | null;
  role: EmployeeRole | null;
  employeeNumber: string;
  hireDate: string;
};

type EmployeeFormProps = {
  mode: "create" | "edit";
  initialValues: EmployeeFormValues;
  branches: BranchDto[];
  isSaving?: boolean;
  errorMessage?: string | null;
  /** Assembled DTO without `isActive` — the edit modal adds it back from the fetched employee. */
  onSubmit: (dto: CreateEmployeeDto) => void;
  onCancel: () => void;
};

export function EmployeeForm({
  mode,
  initialValues,
  branches,
  isSaving = false,
  errorMessage,
  onSubmit,
  onCancel,
}: EmployeeFormProps) {
  const [values, setValues] = useState<EmployeeFormValues>(initialValues);
  const [formError, setFormError] = useState<string | null>(null);

  const update = <K extends keyof EmployeeFormValues>(
    key: K,
    value: EmployeeFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = () => {
    setFormError(null);

    if (!values.firstName.trim() || !values.lastName.trim()) {
      setFormError("El nombre y el apellido son obligatorios.");
      return;
    }
    if (!values.email.trim()) {
      setFormError("El correo electrónico es obligatorio.");
      return;
    }
    if (!values.branchId) {
      setFormError("La sucursal es obligatoria.");
      return;
    }
    if (!values.role) {
      setFormError("El rol es obligatorio.");
      return;
    }
    if (!values.employeeNumber.trim()) {
      setFormError("El número de empleado es obligatorio.");
      return;
    }
    if (!values.hireDate) {
      setFormError("La fecha de contratación es obligatoria.");
      return;
    }

    onSubmit({
      branchId: values.branchId,
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() || null,
      role: values.role,
      employeeNumber: values.employeeNumber.trim(),
      hireDate: values.hireDate,
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Nombre
            <RequiredMark />
          </label>
          <input
            type="text"
            value={values.firstName}
            onChange={(e) => update("firstName", e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Apellido
            <RequiredMark />
          </label>
          <input
            type="text"
            value={values.lastName}
            onChange={(e) => update("lastName", e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Correo electrónico
            <RequiredMark />
          </label>
          <input
            type="email"
            value={values.email}
            onChange={(e) => update("email", e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Teléfono (opcional)
          </label>
          <input
            type="text"
            value={values.phone}
            onChange={(e) => update("phone", e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Sucursal
            <RequiredMark />
          </label>
          <Select
            value={values.branchId !== null ? String(values.branchId) : ""}
            onChange={(value) => update("branchId", value ? Number(value) : null)}
            options={[
              { value: "", label: "Selecciona una sucursal" },
              ...branches.map((branch) => ({
                value: String(branch.id),
                label: branch.name,
              })),
            ]}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Rol
            <RequiredMark />
          </label>
          <Select
            value={values.role ?? ""}
            onChange={(value) => update("role", value as EmployeeRole)}
            options={[
              { value: "", label: "Selecciona un rol" },
              ...EMPLOYEE_ROLE_OPTIONS,
            ]}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Número de empleado
            <RequiredMark />
          </label>
          <input
            type="text"
            value={values.employeeNumber}
            onChange={(e) => update("employeeNumber", e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Fecha de contratación
            <RequiredMark />
          </label>
          <input
            type="date"
            value={values.hireDate}
            onChange={(e) => update("hireDate", e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>
      </div>

      {formError || errorMessage ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {formError || errorMessage}
        </p>
      ) : null}

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
        >
          Cancelar
        </button>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={isSaving}
          className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving
            ? "Guardando..."
            : mode === "create"
              ? "Crear empleado"
              : "Guardar cambios"}
        </button>
      </div>
    </div>
  );
}

export type { EmployeeFormValues };
