import React, { useEffect, useState } from "react";
import {
  CircleCheck,
  CirclePlus,
  CircleX,
  Eye,
  MoreVertical,
  Pencil,
  Truck,
} from "lucide-react";
import {
  DEFAULT_PAGE_SIZE,
  cancelOrder,
  confirmOrder,
  convertOrder,
  getOrders,
} from "../../services/orderService";
import { ApiError } from "../../services/apiClient";
import type {
  ConvertOrderResultDto,
  OrderDto,
  OrderStatus,
} from "../../types/order";
import {
  ORDER_STATUS_LABEL,
  ORDER_STATUS_OPTIONS,
  SERVICE_TYPE_LABEL,
} from "../../types/order";
import { canConvertOrders } from "../../types/auth";
import { useSession } from "../../hooks/useSession";
import { useCustomerNames } from "../../hooks/useCustomerNames";
import { Pagination } from "../../components/Pagination";
import { Select } from "../../components/Select";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { CustomerNameLabel } from "../../components/CustomerNameLabel";
import { Button } from "../../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { OrderDetailModal } from "./OrderDetailModal";
import { OrderCreateModal } from "./OrderCreateModal";
import { OrderEditModal } from "./OrderEditModal";
import { ConvertResultModal } from "./ConvertResultModal";

type OrderAction = "confirm" | "cancel" | "convert";

type ActionTarget = {
  order: OrderDto;
  action: OrderAction;
};

const ACTION_CONFIG: Record<
  OrderAction,
  { title: string; confirmLabel: string; message: (order: OrderDto) => string }
> = {
  confirm: {
    title: "Confirmar orden",
    confirmLabel: "Confirmar",
    message: (order) =>
      `¿Deseas confirmar la orden "${order.orderNumber}"? Ya no podrá editarse.`,
  },
  cancel: {
    title: "Cancelar orden",
    confirmLabel: "Cancelar orden",
    message: (order) =>
      `¿Deseas cancelar la orden "${order.orderNumber}"? Esta acción no se puede deshacer.`,
  },
  convert: {
    title: "Convertir a envío",
    confirmLabel: "Convertir",
    // order.shipmentsCount no está disponible aquí: viene del listado paginado (GET /api/orders),
    // que no lo calcula (evita N+1 en el backend — ver data-model.md). Solo GET /api/orders/{id}
    // (OrderDetailModal) lo calcula de verdad, así que este mensaje no puede mostrar el conteo.
    message: (order) =>
      order.status === "Converted"
        ? `La orden "${order.orderNumber}" ya tiene envíos generados. ¿Deseas generar uno adicional?`
        : `¿Deseas convertir la orden "${order.orderNumber}" en un envío?`,
  },
};

const PAGE_SIZE = DEFAULT_PAGE_SIZE;
const SEARCH_DEBOUNCE_MS = 400;

const OrderList: React.FC = () => {
  const { session } = useSession();
  const canConvert = session ? canConvertOrders(session.role) : false;

  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [pageError, setPageError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [detailOrder, setDetailOrder] = useState<OrderDto | null>(null);

  const [orderNumberSearch, setOrderNumberSearch] = useState("");
  const [debouncedOrderNumberSearch, setDebouncedOrderNumberSearch] =
    useState("");

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editOrder, setEditOrder] = useState<OrderDto | null>(null);

  const [actionTarget, setActionTarget] = useState<ActionTarget | null>(null);
  const [isActing, setIsActing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [convertResult, setConvertResult] =
    useState<ConvertOrderResultDto | null>(null);

  const customerNames = useCustomerNames(
    orders.map((order) => order.customerId),
  );

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const loadOrders = async (
    status: OrderStatus | undefined,
    orderNumberContains: string | undefined,
    pageToLoad: number,
  ) => {
    try {
      setPageError(null);
      setLoading(true);
      const result = await getOrders(
        undefined,
        status,
        orderNumberContains,
        pageToLoad,
        PAGE_SIZE,
      );
      const totalPagesForResult = Math.max(
        1,
        Math.ceil(result.totalCount / PAGE_SIZE),
      );

      if (pageToLoad > totalPagesForResult && pageToLoad !== 1) {
        setPage(1);
        return;
      }

      setOrders(result.items);
      setTotalCount(result.totalCount);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedOrderNumberSearch(orderNumberSearch.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(handle);
  }, [orderNumberSearch]);

  useEffect(() => {
    const status = statusFilter === "all" ? undefined : statusFilter;
    void loadOrders(status, debouncedOrderNumberSearch || undefined, page);
  }, [statusFilter, page, debouncedOrderNumberSearch]);

  const handleOpenDetailModal = (order: OrderDto) => {
    setDetailOrder(order);
    setIsDetailModalOpen(true);
  };

  const handleCloseDetailModal = () => {
    setIsDetailModalOpen(false);
    setDetailOrder(null);
  };

  const handleCreated = () => {
    setIsCreateModalOpen(false);
    const status = statusFilter === "all" ? undefined : statusFilter;
    void loadOrders(status, debouncedOrderNumberSearch || undefined, 1);
    setPage(1);
  };

  const handleOpenEditModal = (order: OrderDto) => {
    setEditOrder(order);
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setEditOrder(null);
  };

  const handleUpdated = () => {
    handleCloseEditModal();
    const status = statusFilter === "all" ? undefined : statusFilter;
    void loadOrders(status, debouncedOrderNumberSearch || undefined, page);
  };

  const handleCloseActionDialog = () => {
    setActionTarget(null);
    setActionError(null);
  };

  const handleConfirmAction = async () => {
    if (!actionTarget) return;

    try {
      setIsActing(true);
      setActionError(null);

      if (actionTarget.action === "confirm") {
        await confirmOrder(actionTarget.order.id);
      } else if (actionTarget.action === "cancel") {
        await cancelOrder(actionTarget.order.id);
      } else {
        const result = await convertOrder(actionTarget.order.id);
        setConvertResult(result);
      }

      const status = statusFilter === "all" ? undefined : statusFilter;
      await loadOrders(status, debouncedOrderNumberSearch || undefined, page);
      handleCloseActionDialog();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al actualizar la orden.",
      );
    } finally {
      setIsActing(false);
    }
  };

  if (loading) {
    return <p className="px-4 py-10 text-slate-600">Cargando órdenes...</p>;
  }

  if (pageError) {
    return <p className="px-4 py-10 text-red-600">{pageError}</p>;
  }

  return (
    <div className="p-6">
      <div className="mb-2">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Órdenes
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Consulta, crea, modifica y filtra cada orden.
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
            value={orderNumberSearch}
            onChange={(e) => setOrderNumberSearch(e.target.value)}
            placeholder="Buscar por número de orden..."
            className="h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <Select
          className="sm:w-56"
          value={statusFilter === "all" ? "all" : statusFilter}
          onChange={(value) => {
            setStatusFilter(value === "all" ? "all" : (value as OrderStatus));
            setPage(1);
          }}
          aria-label="Filtrar por estado"
          options={[
            { value: "all", label: "Filtrar por estado" },
            ...ORDER_STATUS_OPTIONS,
          ]}
        />

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-medium text-white transition hover:bg-slate-700"
        >
          <CirclePlus className="size-4" />
          Nueva orden
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {orders.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No se encontraron registros con este filtro
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Número de orden
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Cliente
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Estado
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Tipo de servicio
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Fecha creación
                  </th>
                  <th className="w-12 px-3 py-4">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 bg-white">
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition-colors hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                      {order.orderNumber}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                      <CustomerNameLabel
                        state={customerNames[order.customerId]}
                      />
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {ORDER_STATUS_LABEL[order.status]}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                      {SERVICE_TYPE_LABEL[order.serviceType]}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>

                    <td className="whitespace-nowrap px-3 py-4 text-sm">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Acciones de la orden"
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
                            onClick={() => handleOpenDetailModal(order)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            <Eye />
                            Ver detalles
                          </DropdownMenuItem>
                          {order.status === "Pending" ? (
                            <DropdownMenuItem
                              onClick={() => handleOpenEditModal(order)}
                              className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                            >
                              <Pencil />
                              Editar
                            </DropdownMenuItem>
                          ) : null}
                          {order.status === "Pending" ? (
                            <DropdownMenuItem
                              onClick={() =>
                                setActionTarget({ order, action: "confirm" })
                              }
                              className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                            >
                              <CircleCheck />
                              Confirmar
                            </DropdownMenuItem>
                          ) : null}
                          {order.status === "Pending" ? (
                            <DropdownMenuItem
                              onClick={() =>
                                setActionTarget({ order, action: "cancel" })
                              }
                              className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                            >
                              <CircleX />
                              Cancelar
                            </DropdownMenuItem>
                          ) : null}
                          {(order.status === "Confirmed" ||
                            order.status === "Converted") &&
                          canConvert ? (
                            <DropdownMenuItem
                              onClick={() =>
                                setActionTarget({ order, action: "convert" })
                              }
                              className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                            >
                              <Truck />
                              {order.status === "Converted"
                                ? "Generar otro envío"
                                : "Convertir a envío"}
                            </DropdownMenuItem>
                          ) : null}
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

      <OrderDetailModal
        isOpen={isDetailModalOpen}
        order={detailOrder}
        onClose={handleCloseDetailModal}
      />

      <OrderCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreated={handleCreated}
      />

      <OrderEditModal
        isOpen={isEditModalOpen}
        order={editOrder}
        onClose={handleCloseEditModal}
        onUpdated={handleUpdated}
      />

      <ConfirmDialog
        isOpen={actionTarget !== null}
        title={actionTarget ? ACTION_CONFIG[actionTarget.action].title : ""}
        message={
          actionTarget
            ? ACTION_CONFIG[actionTarget.action].message(actionTarget.order)
            : ""
        }
        confirmLabel={
          actionTarget
            ? ACTION_CONFIG[actionTarget.action].confirmLabel
            : undefined
        }
        isConfirming={isActing}
        onConfirm={() => void handleConfirmAction()}
        onCancel={handleCloseActionDialog}
      />

      <ConvertResultModal
        result={convertResult}
        onClose={() => setConvertResult(null)}
      />

      {actionError ? (
        <p className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 shadow-lg">
          {actionError}
        </p>
      ) : null}
    </div>
  );
};

export default OrderList;
