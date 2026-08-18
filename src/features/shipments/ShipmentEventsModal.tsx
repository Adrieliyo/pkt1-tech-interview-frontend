import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { ShipmentDto } from "../../types/shipment";
import { SHIPMENT_STATUS_NAME_LABEL } from "../../types/shipment";
import type { ShipmentEventDto } from "../../types/shipmentEvent";
import {
  SHIPMENT_EVENT_TYPE_LABEL,
  DELIVERY_FAILURE_REASON_LABEL,
} from "../../types/shipmentEvent";
import { getEventsByShipment, ApiError } from "../../services/shipmentEventService";

type ShipmentEventsModalProps = {
  isOpen: boolean;
  shipment: ShipmentDto | null;
  onClose: () => void;
};

export function ShipmentEventsModal({
  isOpen,
  shipment,
  onClose,
}: ShipmentEventsModalProps) {
  const [events, setEvents] = useState<ShipmentEventDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !shipment) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    getEventsByShipment(shipment.id)
      .then((data) => {
        if (!cancelled) setEvents(data);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Error al cargar el historial del envío.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, shipment]);

  if (!isOpen || !shipment) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Historial del envío
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {shipment.trackingNumber} — {shipment.recipient}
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

        <div className="mt-6 max-h-96 space-y-3 overflow-y-auto">
          {loading ? (
            <p className="text-sm text-slate-500">Cargando eventos...</p>
          ) : error ? (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          ) : events.length === 0 ? (
            <p className="text-sm text-slate-500">
              Este envío todavía no tiene eventos registrados.
            </p>
          ) : (
            events.map((event) => (
              <div
                key={event.id}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-900">
                    {SHIPMENT_EVENT_TYPE_LABEL[event.eventType]}
                  </p>
                  <p className="whitespace-nowrap text-xs text-slate-500">
                    {new Date(event.occurredAt).toLocaleString()}
                  </p>
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  Estado en ese momento:{" "}
                  {SHIPMENT_STATUS_NAME_LABEL[event.statusSnapshot]}
                </p>

                {event.locationLabel ? (
                  <p className="mt-1 text-sm text-slate-700">
                    {event.locationLabel}
                  </p>
                ) : null}

                {event.notes ? (
                  <p className="mt-1 text-sm text-slate-600">{event.notes}</p>
                ) : null}

                {event.deliveryAttempt ? (
                  <p className="mt-1 text-xs text-slate-500">
                    Intento #{event.deliveryAttempt.attemptNumber}:{" "}
                    {
                      DELIVERY_FAILURE_REASON_LABEL[
                        event.deliveryAttempt.failureReason
                      ]
                    }
                    {event.deliveryAttempt.nextAttemptAt
                      ? ` — próximo intento: ${new Date(
                          event.deliveryAttempt.nextAttemptAt,
                        ).toLocaleString()}`
                      : ""}
                  </p>
                ) : null}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
