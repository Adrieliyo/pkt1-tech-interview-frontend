import React, { useEffect, useState } from "react";
import {
  CirclePlus,
  ClipboardList,
  History,
  MoreVertical,
  RefreshCw,
} from "lucide-react";
import {
  ApiError,
  DEFAULT_PAGE_SIZE,
  getShipmentByTrackingNumber,
  getShipments,
  updateShipmentStatus,
} from "../../services/shipmentService";
import { getOrderByNumber } from "../../services/orderService";
import type { ShipmentDto, ShipmentStatus } from "../../types/shipment";
import {
  SHIPMENT_STATUS_LABEL,
  SHIPMENT_STATUS_NAME_TO_VALUE,
  SHIPMENT_STATUS_OPTIONS,
} from "../../types/shipment";
import type { ShipmentEventDto } from "../../types/shipmentEvent";
import { ShipEditModal } from "./ShipEditModal";
import { ShipmentEventsModal } from "./ShipmentEventsModal";
import { RegisterEventModal } from "./RegisterEventModal";
import { Pagination } from "../../components/Pagination";
import { Select } from "../../components/Select";
import { Button } from "../../components/ui/button";
import { OrderNumberLabel } from "../../components/OrderNumberLabel";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { useSession } from "../../hooks/useSession";
import { useOrderNumbers } from "../../hooks/useOrderNumbers";
import { canManageShipments, canRegisterShipmentEvents } from "../../types/auth";

const PAGE_SIZE = DEFAULT_PAGE_SIZE;
const SEARCH_DEBOUNCE_MS = 400;

const ShipmentList: React.FC = () => {
  const { session } = useSession();
  const canManage = session ? canManageShipments(session.role) : false;
  const canRegisterEvents = session
    ? canRegisterShipmentEvents(session.role)
    : false;

  const [shipments, setShipments] = useState<ShipmentDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [pageError, setPageError] = useState<string | null>(null);

  const [savingEdit, setSavingEdit] = useState(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState<ShipmentDto | null>(
    null,
  );
  const [selectedStatus, setSelectedStatus] = useState<ShipmentStatus>(0);
  const [editModalError, setEditModalError] = useState<string | null>(null);

  const [isEventsModalOpen, setIsEventsModalOpen] = useState(false);
  const [eventsShipment, setEventsShipment] = useState<ShipmentDto | null>(
    null,
  );

  const [isRegisterEventModalOpen, setIsRegisterEventModalOpen] =
    useState(false);
  const [registerEventShipment, setRegisterEventShipment] =
    useState<ShipmentDto | null>(null);

  const [statusFilter, setStatusFilter] = useState<ShipmentStatus | "all">(
    "all",
  );
  const [trackingSearch, setTrackingSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [orderNumberFilter, setOrderNumberFilter] = useState("");
  const [debouncedOrderNumberFilter, setDebouncedOrderNumberFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const loadShipments = async (
    status: ShipmentStatus | undefined,
    orderId: number | undefined,
    pageToLoad: number,
  ) => {
    try {
      setPageError(null);
      setLoading(true);
      const result = await getShipments(status, orderId, pageToLoad, PAGE_SIZE);
      const totalPagesForResult = Math.max(
        1,
        Math.ceil(result.totalCount / PAGE_SIZE),
      );

      if (pageToLoad > totalPagesForResult && pageToLoad !== 1) {
        setPage(1);
        return;
      }

      setShipments(result.items);
      setTotalCount(result.totalCount);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  };

  const searchByTrackingNumber = async (trackingNumber: string) => {
    try {
      setPageError(null);
      setLoading(true);
      const shipment = await getShipmentByTrackingNumber(trackingNumber);
      setShipments([shipment]);
      setTotalCount(1);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setShipments([]);
        setTotalCount(0);
      } else {
        setPageError(err instanceof Error ? err.message : "Error desconocido");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedSearch(trackingSearch.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(handle);
  }, [trackingSearch]);

  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedOrderNumberFilter(orderNumberFilter.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(handle);
  }, [orderNumberFilter]);

  useEffect(() => {
    const status = statusFilter === "all" ? undefined : statusFilter;

    if (debouncedSearch) {
      void searchByTrackingNumber(debouncedSearch);
    } else if (debouncedOrderNumberFilter) {
      // Filters shipments by order number: an exact-match lookup (same convention as the guía
      // search above and as Orders' own order-number search), resolved to an orderId via the
      // existing GET /api/orders/number/{orderNumber} endpoint, then combined with the status
      // filter through the same paginated getShipments call. A nonexistent order number yields
      // zero shipments rather than an error — there's nothing to match, same as an empty result
      // set for any other filter.
      void (async () => {
        try {
          setPageError(null);
          setLoading(true);
          const order = await getOrderByNumber(debouncedOrderNumberFilter);
          await loadShipments(status, order.id, page);
        } catch (err) {
          if (err instanceof ApiError && err.status === 404) {
            setShipments([]);
            setTotalCount(0);
            setLoading(false);
          } else {
            setPageError(err instanceof Error ? err.message : "Error desconocido");
            setLoading(false);
          }
        }
      })();
    } else {
      void loadShipments(status, undefined, page);
    }
  }, [statusFilter, page, debouncedSearch, debouncedOrderNumberFilter]);

  const handleOpenEditModal = (shipment: ShipmentDto) => {
    setSelectedShipment(shipment);
    setSelectedStatus(shipment.status);
    setEditModalError(null);
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setSelectedShipment(null);
    setEditModalError(null);
  };

  const handleOpenEventsModal = (shipment: ShipmentDto) => {
    setEventsShipment(shipment);
    setIsEventsModalOpen(true);
  };

  const handleCloseEventsModal = () => {
    setIsEventsModalOpen(false);
    setEventsShipment(null);
  };

  const handleOpenRegisterEventModal = (shipment: ShipmentDto) => {
    setRegisterEventShipment(shipment);
    setIsRegisterEventModalOpen(true);
  };

  const handleCloseRegisterEventModal = () => {
    setIsRegisterEventModalOpen(false);
    setRegisterEventShipment(null);
  };

  const handleEventRegistered = (event: ShipmentEventDto) => {
    setShipments((current) =>
      current.map((shipment) =>
        shipment.id === event.shipmentId
          ? {
              ...shipment,
              status: SHIPMENT_STATUS_NAME_TO_VALUE[event.statusSnapshot],
            }
          : shipment,
      ),
    );
  };

  const handleSaveStatus = async () => {
    if (!selectedShipment) return;

    try {
      setSavingEdit(true);
      setEditModalError(null);

      await updateShipmentStatus(
        selectedShipment.trackingNumber,
        selectedStatus,
      );

      setShipments((current) =>
        current.map((shipment) =>
          shipment.id === selectedShipment.id
            ? { ...shipment, status: selectedStatus }
            : shipment,
        ),
      );

      handleCloseEditModal();
    } catch (err) {
      setEditModalError(
        err instanceof Error ? err.message : "Error desconocido",
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const orderIds = shipments
    .filter((shipment): shipment is ShipmentDto & { orderId: number } => shipment.orderId !== null)
    .map((shipment) => shipment.orderId);
  const orderNumbers = useOrderNumbers(orderIds);

  if (loading) {
    return <p className="px-4 py-10 text-slate-600">Cargando envíos...</p>;
  }

  if (pageError) {
    return <p className="px-4 py-10 text-red-600">{pageError}</p>;
  }

  return (
    <div className="p-6">
      <div className="mb-2">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Envíos
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Consulta y filtra cada envío.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
        <div className="relative w-full sm:w-60">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400"
          >
            <circle cx="9" cy="9" r="6.5" />
            <path d="m17.5 17.5-4.3-4.3" />
          </svg>

          <input
            type="text"
            value={trackingSearch}
            onChange={(e) => setTrackingSearch(e.target.value)}
            placeholder="Buscar por número de guía..."
            className="h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <div className="relative w-full sm:w-60">
          <ClipboardList className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400" />

          <input
            type="text"
            value={orderNumberFilter}
            onChange={(e) => setOrderNumberFilter(e.target.value)}
            placeholder="Filtrar por número de orden..."
            className="h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <Select
          className="sm:w-56"
          value={statusFilter === "all" ? "all" : String(statusFilter)}
          onChange={(value) => {
            setStatusFilter(
              value === "all" ? "all" : (Number(value) as ShipmentStatus),
            );
            setPage(1);
          }}
          aria-label="Filtrar por estado"
          icon={
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4.5 w-4.5"
            >
              <path d="M3 4.5h14M6 10h8M8.5 15.5h3" />
            </svg>
          }
          options={[
            { value: "all", label: "Filtrar por estado" },
            ...SHIPMENT_STATUS_OPTIONS.map((option) => ({
              value: String(option.value),
              label: option.label,
            })),
          ]}
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {shipments.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No se encontraron registros con este filtro
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Guía
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Destinatario
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Estado
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Orden
                  </th>
                  <th className="w-12 px-3 py-4">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 bg-white">
                {shipments.map((shipment) => (
                  <tr
                    key={shipment.id}
                    className="transition-colors hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                      {shipment.trackingNumber}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                      {shipment.recipient}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {SHIPMENT_STATUS_LABEL[shipment.status]}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                      {shipment.orderId === null ? (
                        <span className="text-slate-400">Envío directo</span>
                      ) : (
                        <OrderNumberLabel state={orderNumbers[shipment.orderId]} />
                      )}
                    </td>

                    <td className="whitespace-nowrap px-3 py-4 text-sm">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Acciones del envío"
                            />
                          }
                        >
                          <MoreVertical className="size-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="min-w-56 p-1.5"
                        >
                          <DropdownMenuItem
                            disabled={!canManage}
                            onClick={() => handleOpenEditModal(shipment)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            <RefreshCw />
                            Modificar estado del envío
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleOpenEventsModal(shipment)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            <History />
                            Mostrar historial del envío
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={!canRegisterEvents}
                            onClick={() =>
                              handleOpenRegisterEventModal(shipment)
                            }
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            <CirclePlus />
                            Agregar nuevo evento
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </div>

      <ShipEditModal
        isOpen={isEditModalOpen}
        shipment={selectedShipment}
        statusValue={selectedStatus}
        isSaving={savingEdit}
        errorMessage={editModalError}
        onStatusChange={setSelectedStatus}
        onClose={handleCloseEditModal}
        onSave={handleSaveStatus}
      />

      <ShipmentEventsModal
        isOpen={isEventsModalOpen}
        shipment={eventsShipment}
        onClose={handleCloseEventsModal}
      />

      {session ? (
        <RegisterEventModal
          isOpen={isRegisterEventModalOpen}
          shipment={registerEventShipment}
          session={session}
          onClose={handleCloseRegisterEventModal}
          onRegistered={handleEventRegistered}
        />
      ) : null}
    </div>
  );
};

export default ShipmentList;
