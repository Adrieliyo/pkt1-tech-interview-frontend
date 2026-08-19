import { useEffect, useState } from "react";
import type { OrderFormValues, PickupType } from "../../types/order";
import { PICKUP_TYPE_OPTIONS, SERVICE_TYPE_OPTIONS, validateOrderForm } from "../../types/order";
import { getCustomers } from "../../services/customerService";
import { getBranches } from "../../services/branchService";
import type { CustomerDetailDto } from "../../types/customer";
import type { BranchDto } from "../../types/branch";
import { Select } from "../../components/Select";
import { RequiredMark } from "../../components/RequiredMark";

function customerDisplayName(customer: CustomerDetailDto): string {
  const name =
    customer.type === "Individual"
      ? `${customer.individual?.firstName ?? ""} ${customer.individual?.lastName ?? ""}`.trim()
      : (customer.business?.businessName ?? "");
  return name ? `${name} (${customer.email})` : customer.email;
}

type OrderFormProps = {
  mode: "create" | "edit";
  initialValues: OrderFormValues;
  fixedCustomerLabel?: string;
  isSaving?: boolean;
  errorMessage?: string | null;
  onSubmit: (values: OrderFormValues) => void;
  onCancel: () => void;
};

export function OrderForm({
  mode,
  initialValues,
  fixedCustomerLabel,
  isSaving = false,
  errorMessage,
  onSubmit,
  onCancel,
}: OrderFormProps) {
  const [values, setValues] = useState<OrderFormValues>(initialValues);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [customers, setCustomers] = useState<CustomerDetailDto[]>([]);
  const [branches, setBranches] = useState<BranchDto[]>([]);

  useEffect(() => {
    if (mode !== "create") return;

    getCustomers(true, undefined, 1, 100)
      .then((result) => setCustomers(result.items))
      .catch(() => setCustomers([]));
  }, [mode]);

  useEffect(() => {
    getBranches(true, undefined, 1, 100)
      .then((result) => setBranches(result.items))
      .catch(() => setBranches([]));
  }, []);

  const update = <K extends keyof OrderFormValues>(
    key: K,
    value: OrderFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const handlePickupTypeChange = (pickupType: PickupType) => {
    setValues((current) => ({
      ...current,
      pickupType,
      pickupAddress: "",
      pickupScheduledAt: "",
      originBranchId: null,
    }));
  };

  const handleSubmit = () => {
    const errors = validateOrderForm(values);
    setFormErrors(errors);
    if (errors.length > 0) return;

    if (mode === "create" && values.customerId === null) {
      setFormErrors(["El cliente es obligatorio."]);
      return;
    }

    onSubmit(values);
  };

  return (
    <div className="space-y-6">
      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">
          Cliente
          {mode === "create" ? <RequiredMark /> : null}
        </label>
        {mode === "create" ? (
          <Select
            value={values.customerId !== null ? String(values.customerId) : ""}
            onChange={(value) => update("customerId", value ? Number(value) : null)}
            options={[
              { value: "", label: "Selecciona un cliente" },
              ...customers.map((customer) => ({
                value: String(customer.id),
                label: customerDisplayName(customer),
              })),
            ]}
          />
        ) : (
          <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-600">
            {fixedCustomerLabel}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Tipo de servicio
            <RequiredMark />
          </label>
          <Select
            value={values.serviceType ?? ""}
            onChange={(value) => update("serviceType", value as OrderFormValues["serviceType"])}
            options={[
              { value: "", label: "Selecciona un tipo" },
              ...SERVICE_TYPE_OPTIONS,
            ]}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Tipo de recolección
            <RequiredMark />
          </label>
          <Select
            value={values.pickupType ?? ""}
            onChange={(value) => handlePickupTypeChange(value as PickupType)}
            options={[
              { value: "", label: "Selecciona un tipo" },
              ...PICKUP_TYPE_OPTIONS,
            ]}
          />
        </div>
      </div>

      {values.pickupType === "HomePickup" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Dirección de recolección
              <RequiredMark />
            </label>
            <input
              type="text"
              value={values.pickupAddress}
              onChange={(e) => update("pickupAddress", e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Fecha y hora de recolección
              <RequiredMark />
            </label>
            <input
              type="datetime-local"
              value={values.pickupScheduledAt}
              onChange={(e) => update("pickupScheduledAt", e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>
        </div>
      ) : null}

      {values.pickupType === "DropOff" ? (
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Sucursal de origen
            <RequiredMark />
          </label>
          <Select
            value={values.originBranchId !== null ? String(values.originBranchId) : ""}
            onChange={(value) => update("originBranchId", value ? Number(value) : null)}
            options={[
              { value: "", label: "Selecciona una sucursal" },
              ...branches.map((branch) => ({
                value: String(branch.id),
                label: branch.name,
              })),
            ]}
          />
        </div>
      ) : null}

      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Destinatario</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Nombre
              <RequiredMark />
            </label>
            <input
              type="text"
              value={values.recipientName}
              onChange={(e) => update("recipientName", e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Teléfono
              <RequiredMark />
            </label>
            <input
              type="text"
              value={values.recipientPhone}
              onChange={(e) => update("recipientPhone", e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Dirección
              <RequiredMark />
            </label>
            <input
              type="text"
              value={values.recipientAddress}
              onChange={(e) => update("recipientAddress", e.target.value)}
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
              value={values.recipientCity}
              onChange={(e) => update("recipientCity", e.target.value)}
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
              value={values.recipientState}
              onChange={(e) => update("recipientState", e.target.value)}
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
              value={values.recipientZipCode}
              onChange={(e) => update("recipientZipCode", e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Paquete</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Peso declarado (kg)
              <RequiredMark />
            </label>
            <input
              type="number"
              value={values.declaredWeightKg}
              onChange={(e) => update("declaredWeightKg", e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Precio cotizado
              <RequiredMark />
            </label>
            <input
              type="number"
              value={values.quotedPrice}
              onChange={(e) => update("quotedPrice", e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Ancho (cm)
              <RequiredMark />
            </label>
            <input
              type="number"
              value={values.declaredWidthCm}
              onChange={(e) => update("declaredWidthCm", e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Alto (cm)
              <RequiredMark />
            </label>
            <input
              type="number"
              value={values.declaredHeightCm}
              onChange={(e) => update("declaredHeightCm", e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Largo (cm)
              <RequiredMark />
            </label>
            <input
              type="number"
              value={values.declaredLengthCm}
              onChange={(e) => update("declaredLengthCm", e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Notas (opcional)
            </label>
            <input
              type="text"
              value={values.notes}
              onChange={(e) => update("notes", e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>
        </div>
      </div>

      {formErrors.length > 0 || errorMessage ? (
        <div className="space-y-1 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {formErrors.length > 0
            ? formErrors.map((message) => <p key={message}>{message}</p>)
            : <p>{errorMessage}</p>}
        </div>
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
              ? "Crear orden"
              : "Guardar cambios"}
        </button>
      </div>
    </div>
  );
}
