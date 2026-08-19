import { X } from "lucide-react";
import type { CustomerDetailDto } from "../../types/customer";
import { CUSTOMER_TYPE_LABEL } from "../../types/customer";

type CustomerDetailModalProps = {
  isOpen: boolean;
  customer: CustomerDetailDto | null;
  onClose: () => void;
};

export function CustomerDetailModal({
  isOpen,
  customer,
  onClose,
}: CustomerDetailModalProps) {
  if (!isOpen || !customer) return null;

  const title =
    customer.type === "Individual"
      ? `${customer.individual?.firstName ?? ""} ${customer.individual?.lastName ?? ""}`.trim()
      : (customer.business?.businessName ?? "");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {CUSTOMER_TYPE_LABEL[customer.type]} — {customer.email}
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

        <div className="mt-6 max-h-96 space-y-6 overflow-y-auto">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Teléfono
              </p>
              <p className="mt-1 text-sm text-slate-700">{customer.phone}</p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Dirección
              </p>
              <p className="mt-1 text-sm text-slate-700">{customer.address}</p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Ciudad / Estado
              </p>
              <p className="mt-1 text-sm text-slate-700">
                {customer.city}, {customer.state}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Código postal / País
              </p>
              <p className="mt-1 text-sm text-slate-700">
                {customer.zipCode}, {customer.country}
              </p>
            </div>
          </div>

          {customer.type === "Individual" && customer.individual ? (
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                Datos de persona física
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Nombre completo
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {customer.individual.firstName} {customer.individual.lastName}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Fecha de nacimiento
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {customer.individual.birthDate
                      ? new Date(customer.individual.birthDate).toLocaleDateString()
                      : "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Identificador gubernamental (CURP)
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {customer.individual.governmentId}
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {customer.type === "Business" && customer.business ? (
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                Datos de persona moral
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Razón social
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {customer.business.businessName}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    RFC
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {customer.business.taxId}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Representante legal
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {customer.business.legalRepresentative}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Industria
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {customer.business.industry || "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Límite de crédito
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {customer.business.creditLimit !== null
                      ? customer.business.creditLimit
                      : "—"}
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
