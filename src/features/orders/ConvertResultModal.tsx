import { PackageCheck } from "lucide-react";
import type { ConvertOrderResultDto } from "../../types/order";

type ConvertResultModalProps = {
  result: ConvertOrderResultDto | null;
  onClose: () => void;
};

export function ConvertResultModal({ result, onClose }: ConvertResultModalProps) {
  if (!result) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-xl">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-green-100 text-green-700">
          <PackageCheck className="size-6" />
        </div>

        <h2 className="mt-4 text-lg font-semibold text-slate-900">
          Orden convertida a envío
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Se generó el envío con el siguiente número de guía:
        </p>
        <p className="mt-3 rounded-xl bg-slate-100 px-4 py-3 text-base font-semibold tracking-wide text-slate-900">
          {result.trackingNumber}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
        >
          Cerrar
        </button>
      </div>
    </div>
  );
}
