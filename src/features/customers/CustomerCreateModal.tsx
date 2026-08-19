import { useState } from "react";
import { X } from "lucide-react";
import {
  createBusinessCustomer,
  createIndividualCustomer,
} from "../../services/customerService";
import { ApiError } from "../../services/apiClient";
import { CustomerForm } from "./CustomerForm";
import type { CustomerFormOutput } from "./CustomerForm";

type CustomerCreateModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
};

export function CustomerCreateModal({
  isOpen,
  onClose,
  onCreated,
}: CustomerCreateModalProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (output: CustomerFormOutput) => {
    try {
      setIsSaving(true);
      setErrorMessage(null);

      if (output.type === "Individual") {
        await createIndividualCustomer({ ...output.base, ...output.individual });
      } else {
        await createBusinessCustomer({ ...output.base, ...output.business });
      }

      onCreated();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al registrar el cliente.",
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
              Nuevo cliente
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Elige el tipo de cliente y captura sus datos.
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
            mode="create"
            initialValues={{
              type: null,
              email: "",
              phone: "",
              address: "",
              city: "",
              state: "",
              zipCode: "",
              country: "",
              firstName: "",
              lastName: "",
              birthDate: "",
              governmentId: "",
              businessName: "",
              taxId: "",
              legalRepresentative: "",
              industry: "",
              creditLimit: "",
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
