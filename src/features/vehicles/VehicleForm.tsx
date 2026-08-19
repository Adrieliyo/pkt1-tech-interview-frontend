import { useState } from "react";
import type { BranchDto } from "../../types/branch";
import type { CreateVehicleDto, VehicleType } from "../../types/vehicle";
import { VEHICLE_TYPE_OPTIONS } from "../../types/vehicle";
import { Select } from "../../components/Select";
import { RequiredMark } from "../../components/RequiredMark";

type VehicleFormValues = {
  plate: string;
  type: VehicleType | null;
  brand: string;
  model: string;
  year: string;
  maxWeightKg: string;
  branchId: number | null;
};

type VehicleFormProps = {
  mode: "create" | "edit";
  initialValues: VehicleFormValues;
  branches: BranchDto[];
  isSaving?: boolean;
  errorMessage?: string | null;
  /** Assembled DTO without `isActive` — the edit modal adds it back from the fetched vehicle. */
  onSubmit: (dto: CreateVehicleDto) => void;
  onCancel: () => void;
};

const CURRENT_YEAR = new Date().getFullYear();

export function VehicleForm({
  mode,
  initialValues,
  branches,
  isSaving = false,
  errorMessage,
  onSubmit,
  onCancel,
}: VehicleFormProps) {
  const [values, setValues] = useState<VehicleFormValues>(initialValues);
  const [formError, setFormError] = useState<string | null>(null);

  const update = <K extends keyof VehicleFormValues>(
    key: K,
    value: VehicleFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = () => {
    setFormError(null);

    if (!values.plate.trim()) {
      setFormError("La placa es obligatoria.");
      return;
    }
    if (!values.type) {
      setFormError("El tipo de vehículo es obligatorio.");
      return;
    }
    if (!values.brand.trim() || !values.model.trim()) {
      setFormError("La marca y el modelo son obligatorios.");
      return;
    }
    if (!values.branchId) {
      setFormError("La sucursal es obligatoria.");
      return;
    }

    const year = Number(values.year);
    if (!values.year || Number.isNaN(year)) {
      setFormError("El año de fabricación es obligatorio.");
      return;
    }
    if (year > CURRENT_YEAR) {
      setFormError("El año de fabricación no puede ser futuro.");
      return;
    }

    const maxWeightKg = Number(values.maxWeightKg);
    if (!values.maxWeightKg || Number.isNaN(maxWeightKg) || maxWeightKg <= 0) {
      setFormError("La capacidad máxima de carga debe ser un valor positivo.");
      return;
    }

    onSubmit({
      branchId: values.branchId,
      plate: values.plate.trim(),
      type: values.type,
      brand: values.brand.trim(),
      model: values.model.trim(),
      year,
      maxWeightKg,
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Placa
            <RequiredMark />
          </label>
          <input
            type="text"
            value={values.plate}
            onChange={(e) => update("plate", e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Tipo
            <RequiredMark />
          </label>
          <Select
            value={values.type ?? ""}
            onChange={(value) => update("type", value as VehicleType)}
            options={[
              { value: "", label: "Selecciona un tipo" },
              ...VEHICLE_TYPE_OPTIONS,
            ]}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Marca
            <RequiredMark />
          </label>
          <input
            type="text"
            value={values.brand}
            onChange={(e) => update("brand", e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Modelo
            <RequiredMark />
          </label>
          <input
            type="text"
            value={values.model}
            onChange={(e) => update("model", e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Año de fabricación
            <RequiredMark />
          </label>
          <input
            type="number"
            value={values.year}
            onChange={(e) => update("year", e.target.value)}
            placeholder={String(CURRENT_YEAR)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Capacidad máxima de carga (kg)
            <RequiredMark />
          </label>
          <input
            type="number"
            value={values.maxWeightKg}
            onChange={(e) => update("maxWeightKg", e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div className="sm:col-span-2">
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
              ? "Registrar vehículo"
              : "Guardar cambios"}
        </button>
      </div>
    </div>
  );
}

export type { VehicleFormValues };
