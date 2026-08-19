import { X } from "lucide-react";
import type { BranchDto } from "../../types/branch";
import {
  BRANCH_TYPE_LABEL,
  SCHEDULE_DAY_LABEL,
  SCHEDULE_DAY_ORDER,
} from "../../types/branch";

type BranchDetailModalProps = {
  isOpen: boolean;
  branch: BranchDto | null;
  onClose: () => void;
};

export function BranchDetailModal({
  isOpen,
  branch,
  onClose,
}: BranchDetailModalProps) {
  if (!isOpen || !branch) return null;

  const scheduleByDay = new Map(
    branch.schedule.map((entry) => [entry.dayOfWeek, entry]),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              {branch.name}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {BRANCH_TYPE_LABEL[branch.type]} —{" "}
              {branch.isActive ? "Activa" : "Inactiva"}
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
                Dirección
              </p>
              <p className="mt-1 text-sm text-slate-700">{branch.address}</p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Ciudad / Estado
              </p>
              <p className="mt-1 text-sm text-slate-700">
                {branch.city}, {branch.state}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Código postal
              </p>
              <p className="mt-1 text-sm text-slate-700">{branch.zipCode}</p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Teléfono
              </p>
              <p className="mt-1 text-sm text-slate-700">
                {branch.phone || "—"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Coordenadas
              </p>
              <p className="mt-1 text-sm text-slate-700">
                {branch.latitude !== null && branch.longitude !== null
                  ? `${branch.latitude}, ${branch.longitude}`
                  : "—"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Fecha de creación
              </p>
              <p className="mt-1 text-sm text-slate-700">
                {new Date(branch.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Horario semanal
            </p>
            <div className="mt-2 space-y-2">
              {SCHEDULE_DAY_ORDER.map((day) => {
                const entry = scheduleByDay.get(day);
                return (
                  <div
                    key={day}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5"
                  >
                    <span className="text-sm font-medium text-slate-900">
                      {SCHEDULE_DAY_LABEL[day]}
                    </span>
                    <span className="text-sm text-slate-600">
                      {!entry || entry.isClosed
                        ? "Cerrado"
                        : `${entry.opensAt} — ${entry.closesAt}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
