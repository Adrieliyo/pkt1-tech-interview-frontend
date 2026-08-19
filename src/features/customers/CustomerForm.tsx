import { useState } from "react";
import type { CustomerType } from "../../types/customer";
import {
  CUSTOMER_TYPE_OPTIONS,
  validateGovernmentId,
  validateTaxId,
} from "../../types/customer";
import { Select } from "../../components/Select";
import { RequiredMark } from "../../components/RequiredMark";

type CustomerFormValues = {
  type: CustomerType | null;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  governmentId: string;
  businessName: string;
  taxId: string;
  legalRepresentative: string;
  industry: string;
  creditLimit: string;
};

/** Assembled, type-discriminated output — the caller (create/edit modal) knows what to do with
 * each branch (call the matching create endpoint, or fold into an UpdateCustomerDto). */
type CustomerFormOutput =
  | {
      type: "Individual";
      base: {
        email: string;
        phone: string;
        address: string;
        city: string;
        state: string;
        zipCode: string;
        country: string;
      };
      individual: {
        firstName: string;
        lastName: string;
        birthDate: string | null;
        governmentId: string;
      };
    }
  | {
      type: "Business";
      base: {
        email: string;
        phone: string;
        address: string;
        city: string;
        state: string;
        zipCode: string;
        country: string;
      };
      business: {
        businessName: string;
        taxId: string;
        legalRepresentative: string;
        industry: string | null;
        creditLimit: number | null;
      };
    };

type CustomerFormProps = {
  mode: "create" | "edit";
  initialValues: CustomerFormValues;
  isSaving?: boolean;
  errorMessage?: string | null;
  onSubmit: (output: CustomerFormOutput) => void;
  onCancel: () => void;
};

export function CustomerForm({
  mode,
  initialValues,
  isSaving = false,
  errorMessage,
  onSubmit,
  onCancel,
}: CustomerFormProps) {
  const [values, setValues] = useState<CustomerFormValues>(initialValues);
  const [formError, setFormError] = useState<string | null>(null);

  const update = <K extends keyof CustomerFormValues>(
    key: K,
    value: CustomerFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const handleTypeChange = (type: CustomerType) => {
    // Clear the other type's fields so a stray value never gets submitted for the wrong type.
    setValues((current) => ({
      ...current,
      type,
      firstName: "",
      lastName: "",
      birthDate: "",
      governmentId: "",
      businessName: "",
      taxId: "",
      legalRepresentative: "",
      industry: "",
      creditLimit: "",
    }));
  };

  const handleSubmit = () => {
    setFormError(null);

    if (
      !values.email.trim() ||
      !values.phone.trim() ||
      !values.address.trim() ||
      !values.city.trim() ||
      !values.state.trim() ||
      !values.zipCode.trim() ||
      !values.country.trim()
    ) {
      setFormError("Correo, teléfono y dirección completa son obligatorios.");
      return;
    }
    if (!values.type) {
      setFormError("El tipo de cliente es obligatorio.");
      return;
    }

    const base = {
      email: values.email.trim(),
      phone: values.phone.trim(),
      address: values.address.trim(),
      city: values.city.trim(),
      state: values.state.trim(),
      zipCode: values.zipCode.trim(),
      country: values.country.trim(),
    };

    if (values.type === "Individual") {
      if (!values.firstName.trim() || !values.lastName.trim()) {
        setFormError("El nombre y el apellido son obligatorios.");
        return;
      }
      if (!validateGovernmentId(values.governmentId.trim())) {
        setFormError(
          "El identificador gubernamental no tiene el formato oficial de CURP (18 caracteres).",
        );
        return;
      }

      onSubmit({
        type: "Individual",
        base,
        individual: {
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          birthDate: values.birthDate || null,
          governmentId: values.governmentId.trim(),
        },
      });
      return;
    }

    if (!values.businessName.trim() || !values.legalRepresentative.trim()) {
      setFormError("La razón social y el representante legal son obligatorios.");
      return;
    }
    if (!validateTaxId(values.taxId.trim())) {
      setFormError(
        "El RFC no tiene el formato oficial de persona moral (12 caracteres).",
      );
      return;
    }

    const creditLimit = values.creditLimit.trim()
      ? Number(values.creditLimit)
      : null;
    if (creditLimit !== null && (Number.isNaN(creditLimit) || creditLimit < 0)) {
      setFormError("El límite de crédito no puede ser negativo.");
      return;
    }

    onSubmit({
      type: "Business",
      base,
      business: {
        businessName: values.businessName.trim(),
        taxId: values.taxId.trim(),
        legalRepresentative: values.legalRepresentative.trim(),
        industry: values.industry.trim() || null,
        creditLimit,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">
          Tipo de cliente
          <RequiredMark />
        </label>
        {mode === "create" ? (
          <Select
            value={values.type ?? ""}
            onChange={(value) => handleTypeChange(value as CustomerType)}
            options={[
              { value: "", label: "Selecciona un tipo" },
              ...CUSTOMER_TYPE_OPTIONS,
            ]}
          />
        ) : (
          <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-600">
            {values.type === "Individual" ? "Persona física" : "Persona moral"}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            Teléfono
            <RequiredMark />
          </label>
          <input
            type="text"
            value={values.phone}
            onChange={(e) => update("phone", e.target.value)}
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
            País
            <RequiredMark />
          </label>
          <input
            type="text"
            value={values.country}
            onChange={(e) => update("country", e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>
      </div>

      {values.type === "Individual" ? (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-900">
            Datos de persona física
          </h3>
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
                Fecha de nacimiento (opcional)
              </label>
              <input
                type="date"
                value={values.birthDate}
                onChange={(e) => update("birthDate", e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Identificador gubernamental (CURP)
                <RequiredMark />
              </label>
              <input
                type="text"
                value={values.governmentId}
                onChange={(e) =>
                  update("governmentId", e.target.value.toUpperCase())
                }
                placeholder="18 caracteres"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
              />
            </div>
          </div>
        </div>
      ) : null}

      {values.type === "Business" ? (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-900">
            Datos de persona moral
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Razón social
                <RequiredMark />
              </label>
              <input
                type="text"
                value={values.businessName}
                onChange={(e) => update("businessName", e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                RFC
                <RequiredMark />
              </label>
              <input
                type="text"
                value={values.taxId}
                onChange={(e) => update("taxId", e.target.value.toUpperCase())}
                placeholder="12 caracteres"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Representante legal
                <RequiredMark />
              </label>
              <input
                type="text"
                value={values.legalRepresentative}
                onChange={(e) => update("legalRepresentative", e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Industria (opcional)
              </label>
              <input
                type="text"
                value={values.industry}
                onChange={(e) => update("industry", e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Límite de crédito (opcional)
              </label>
              <input
                type="number"
                value={values.creditLimit}
                onChange={(e) => update("creditLimit", e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
              />
            </div>
          </div>
        </div>
      ) : null}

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
              ? "Crear cliente"
              : "Guardar cambios"}
        </button>
      </div>
    </div>
  );
}

export type { CustomerFormValues, CustomerFormOutput };
