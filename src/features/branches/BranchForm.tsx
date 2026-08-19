import { useState } from "react";
import type {
  BranchType,
  CreateBranchDto,
  ScheduleEntryInputDto,
} from "../../types/branch";
import { BRANCH_TYPE_OPTIONS, validateWeeklySchedule } from "../../types/branch";
import { Select } from "../../components/Select";
import { RequiredMark } from "../../components/RequiredMark";
import { WeeklyScheduleField } from "./WeeklyScheduleField";

type BranchFormValues = {
  name: string;
  type: BranchType | null;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  phone: string;
  latitude: string;
  longitude: string;
  schedule: ScheduleEntryInputDto[];
};

type BranchFormProps = {
  mode: "create" | "edit";
  initialValues: BranchFormValues;
  isSaving?: boolean;
  errorMessage?: string | null;
  /** Assembled DTO without `isActive` — the edit page adds it back from the fetched branch. */
  onSubmit: (dto: CreateBranchDto) => void;
  onCancel: () => void;
};

export function BranchForm({
  mode,
  initialValues,
  isSaving = false,
  errorMessage,
  onSubmit,
  onCancel,
}: BranchFormProps) {
  const [values, setValues] = useState<BranchFormValues>(initialValues);
  const [formError, setFormError] = useState<string | null>(null);
  const [entryErrors, setEntryErrors] = useState<
    ReturnType<typeof validateWeeklySchedule>["entryErrors"]
  >({});

  const update = <K extends keyof BranchFormValues>(
    key: K,
    value: BranchFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = () => {
    setFormError(null);

    if (!values.name.trim()) {
      setFormError("El nombre es obligatorio.");
      return;
    }
    if (!values.type) {
      setFormError("El tipo de sucursal es obligatorio.");
      return;
    }
    if (!values.address.trim() || !values.city.trim() || !values.state.trim() || !values.zipCode.trim()) {
      setFormError("Dirección, ciudad, estado y código postal son obligatorios.");
      return;
    }

    const scheduleValidation = validateWeeklySchedule(values.schedule);
    setEntryErrors(scheduleValidation.entryErrors);
    if (!scheduleValidation.isValid) {
      setFormError(
        scheduleValidation.formError ??
          "Revisa los errores del horario semanal.",
      );
      return;
    }

    const latitude = values.latitude.trim() ? Number(values.latitude) : null;
    const longitude = values.longitude.trim() ? Number(values.longitude) : null;

    const base = {
      name: values.name.trim(),
      type: values.type,
      address: values.address.trim(),
      city: values.city.trim(),
      state: values.state.trim(),
      zipCode: values.zipCode.trim(),
      latitude,
      longitude,
      phone: values.phone.trim() || null,
      schedule: values.schedule,
    };

    onSubmit(base);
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
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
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
            onChange={(value) => update("type", value as BranchType)}
            options={[
              { value: "", label: "Selecciona un tipo" },
              ...BRANCH_TYPE_OPTIONS,
            ]}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Dirección
            <RequiredMark />
          </label>
          <input
            type="text"
            value={values.address}
            onChange={(e) => update("address", e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Ciudad
            <RequiredMark />
          </label>
          <input
            type="text"
            value={values.city}
            onChange={(e) => update("city", e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Estado
            <RequiredMark />
          </label>
          <input
            type="text"
            value={values.state}
            onChange={(e) => update("state", e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Código postal
            <RequiredMark />
          </label>
          <input
            type="text"
            value={values.zipCode}
            onChange={(e) => update("zipCode", e.target.value)}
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
            Latitud (opcional)
          </label>
          <input
            type="number"
            value={values.latitude}
            onChange={(e) => update("latitude", e.target.value)}
            placeholder="-90 a 90"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Longitud (opcional)
          </label>
          <input
            type="number"
            value={values.longitude}
            onChange={(e) => update("longitude", e.target.value)}
            placeholder="-180 a 180"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-900">
          Horario semanal
        </h3>
        <WeeklyScheduleField
          schedule={values.schedule}
          entryErrors={entryErrors}
          onChange={(schedule) => update("schedule", schedule)}
        />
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
              ? "Crear sucursal"
              : "Guardar cambios"}
        </button>
      </div>
    </div>
  );
}

export type { BranchFormValues };
