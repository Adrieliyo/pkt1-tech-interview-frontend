import { X } from "lucide-react";
import { RequiredMark } from "../../components/RequiredMark";

type ShipmentCreateModalProps = {
  isOpen: boolean;
  recipient: string;
  isSaving?: boolean;
  errorMessage?: string | null;
  onRecipientChange: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
};

export function ShipmentCreateModal({
  isOpen,
  recipient,
  isSaving = false,
  errorMessage,
  onRecipientChange,
  onClose,
  onSave,
}: ShipmentCreateModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Nuevo envío
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Captura el nombre completo de la persona o empresa que recibirá el
              envío.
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

        <div className="mt-6 space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Nombre del destinatario
              <RequiredMark />
            </label>
            <input
              type="text"
              value={recipient}
              onChange={(e) => onRecipientChange(e.target.value)}
              placeholder="Ej. Juan Pérez / ACME Logistics S.A."
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>

          {errorMessage ? (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMessage}
            </p>
          ) : null}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={onSave}
              disabled={isSaving || recipient.trim().length === 0}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? "Guardando..." : "Crear envío"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
