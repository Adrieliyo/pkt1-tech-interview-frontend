import { useState } from "react";
import { X } from "lucide-react";
import type { CustomerDetailDto, UpdateCustomerDto } from "../../types/customer";
import { updateCustomer } from "../../services/customerService";
import { ApiError } from "../../services/apiClient";
import { CustomerForm } from "./CustomerForm";
import type { CustomerFormOutput } from "./CustomerForm";

type CustomerEditModalProps = {
  isOpen: boolean;
  customer: CustomerDetailDto | null;
  onClose: () => void;
  onUpdated: () => void;
};

export function CustomerEditModal({
  isOpen,
  customer,
  onClose,
  onUpdated,
}: CustomerEditModalProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen || !customer) return null;

  const handleSubmit = async (output: CustomerFormOutput) => {
    try {
      setIsSaving(true);
      setErrorMessage(null);

      const dto: UpdateCustomerDto = {
        ...output.base,
        isActive: customer.isActive,
        firstName: output.type === "Individual" ? output.individual.firstName : null,
        lastName: output.type === "Individual" ? output.individual.lastName : null,
        birthDate: output.type === "Individual" ? output.individual.birthDate : null,
        governmentId:
          output.type === "Individual" ? output.individual.governmentId : null,
        businessName: output.type === "Business" ? output.business.businessName : null,
        taxId: output.type === "Business" ? output.business.taxId : null,
        legalRepresentative:
          output.type === "Business" ? output.business.legalRepresentative : null,
        industry: output.type === "Business" ? output.business.industry : null,
        creditLimit: output.type === "Business" ? output.business.creditLimit : null,
      };

      await updateCustomer(customer.id, dto);
      onUpdated();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al actualizar el cliente.",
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
              Editar cliente
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Actualiza los datos del cliente. El tipo no puede cambiarse.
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
          <CustomerForm
            key={customer.id}
            mode="edit"
            initialValues={{
              type: customer.type,
              email: customer.email,
              phone: customer.phone,
              address: customer.address,
              city: customer.city,
              state: customer.state,
              zipCode: customer.zipCode,
              country: customer.country,
              firstName: customer.individual?.firstName ?? "",
              lastName: customer.individual?.lastName ?? "",
              birthDate: customer.individual?.birthDate ?? "",
              governmentId: customer.individual?.governmentId ?? "",
              businessName: customer.business?.businessName ?? "",
              taxId: customer.business?.taxId ?? "",
              legalRepresentative: customer.business?.legalRepresentative ?? "",
              industry: customer.business?.industry ?? "",
              creditLimit:
                customer.business?.creditLimit !== null &&
                customer.business?.creditLimit !== undefined
                  ? String(customer.business.creditLimit)
                  : "",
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
