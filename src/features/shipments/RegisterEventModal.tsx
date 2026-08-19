import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { RequiredMark } from "../../components/RequiredMark";
import type { ShipmentDto } from "../../types/shipment";
import type {
  RegisterableEventType,
  ShipmentEventDto,
} from "../../types/shipmentEvent";
import {
  SHIPMENT_EVENT_TYPE_LABEL,
  getRegisterableEventTypes,
} from "../../types/shipmentEvent";
import type { UserSessionDto } from "../../types/auth";
import { canViewEmployees } from "../../types/auth";
import type { EmployeeDto } from "../../types/employee";
import { registerEvent, ApiError } from "../../services/shipmentEventService";
import { getDrivers, ApiError as EmployeeApiError } from "../../services/employeeService";

type RegisterEventModalProps = {
  isOpen: boolean;
  shipment: ShipmentDto | null;
  session: UserSessionDto;
  onClose: () => void;
  onRegistered: (event: ShipmentEventDto) => void;
};

function nowForDateTimeLocalInput(): string {
  const now = new Date();
  now.setSeconds(0, 0);
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function RegisterEventModal({
  isOpen,
  shipment,
  session,
  onClose,
  onRegistered,
}: RegisterEventModalProps) {
  const registerableTypes = getRegisterableEventTypes(session.role);
  const canPickDriver = canViewEmployees(session.role);

  const [eventType, setEventType] = useState<RegisterableEventType>(
    registerableTypes[0],
  );
  const [employeeId, setEmployeeId] = useState("");
  const [locationLabel, setLocationLabel] = useState("");
  const [notes, setNotes] = useState("");
  const [occurredAt, setOccurredAt] = useState(nowForDateTimeLocalInput());
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [drivers, setDrivers] = useState<EmployeeDto[]>([]);
  const [driversLoading, setDriversLoading] = useState(false);
  const [driversError, setDriversError] = useState<string | null>(null);

  const requiresDriver = eventType === "OutForDelivery";

  useEffect(() => {
    if (!isOpen || !requiresDriver || !canPickDriver) return;

    let cancelled = false;
    setDriversLoading(true);
    setDriversError(null);

    getDrivers(session.branchId)
      .then((data) => {
        if (!cancelled) setDrivers(data);
      })
      .catch((err) => {
        if (cancelled) return;
        setDriversError(
          err instanceof EmployeeApiError
            ? err.message
            : "No se pudo cargar la lista de conductores.",
        );
      })
      .finally(() => {
        if (!cancelled) setDriversLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, requiresDriver, canPickDriver, session.branchId]);

  if (!isOpen || !shipment) return null;

  const resetAndClose = () => {
    setEventType(registerableTypes[0]);
    setEmployeeId("");
    setLocationLabel("");
    setNotes("");
    setOccurredAt(nowForDateTimeLocalInput());
    setError(null);
    setDrivers([]);
    setDriversError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (requiresDriver && !employeeId.trim()) {
      setError(
        "Este tipo de evento requiere seleccionar al conductor que sale a reparto.",
      );
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      const event = await registerEvent(shipment.id, {
        eventType,
        employeeId: employeeId.trim() ? Number(employeeId) : null,
        locationLabel: locationLabel.trim() || null,
        notes: notes.trim() || null,
        occurredAt: new Date(occurredAt).toISOString(),
      });

      onRegistered(event);
      resetAndClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Error al registrar el evento.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const useManualEmployeeIdInput =
    !requiresDriver || !canPickDriver || driversError !== null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Agregar nuevo evento
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {shipment.trackingNumber} — {shipment.recipient}
            </p>
          </div>

          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Cerrar"
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Tipo de evento
            </label>
            <select
              value={eventType}
              onChange={(e) => {
                setEventType(e.target.value as RegisterableEventType);
                setEmployeeId("");
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            >
              {registerableTypes.map((type) => (
                <option key={type} value={type}>
                  {SHIPMENT_EVENT_TYPE_LABEL[type]}
                </option>
              ))}
            </select>
          </div>

          {requiresDriver ? (
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Conductor
                <RequiredMark />
              </label>

              {!canPickDriver ? (
                <>
                  <input
                    type="number"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    placeholder="ID del conductor"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
                  />
                  <p className="mt-2 text-xs text-slate-500">
                    Tu rol no tiene acceso al directorio de empleados —
                    ingresa el ID del conductor manualmente.
                  </p>
                </>
              ) : driversLoading ? (
                <p className="text-sm text-slate-500">
                  Cargando conductores disponibles...
                </p>
              ) : useManualEmployeeIdInput ? (
                <>
                  <input
                    type="number"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    placeholder="ID del conductor"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
                  />
                  {driversError ? (
                    <p className="mt-2 text-xs text-red-600">
                      {driversError} Ingresa el ID manualmente.
                    </p>
                  ) : null}
                </>
              ) : drivers.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No hay conductores activos disponibles
                  {session.branchId ? " en tu sucursal" : ""}.
                </p>
              ) : (
                <select
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
                >
                  <option value="">Selecciona un conductor...</option>
                  {drivers.map((driver) => (
                    <option key={driver.id} value={driver.id}>
                      {driver.firstName} {driver.lastName} (
                      {driver.employeeNumber})
                    </option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                ID de empleado (opcional)
              </label>
              <input
                type="number"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                placeholder="Ej. 12"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
              />
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Ubicación (opcional)
            </label>
            <input
              type="text"
              value={locationLabel}
              onChange={(e) => setLocationLabel(e.target.value)}
              placeholder="Ej. Sucursal Centro"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Notas (opcional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Fecha y hora del evento
              <RequiredMark />
            </label>
            <input
              type="datetime-local"
              value={occurredAt}
              max={nowForDateTimeLocalInput()}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>

          {error ? (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? "Guardando..." : "Registrar evento"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
