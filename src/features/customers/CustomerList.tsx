import React, { useEffect, useState } from "react";
import {
  CirclePlus,
  Eye,
  MoreVertical,
  Pencil,
  Power,
  PowerOff,
} from "lucide-react";
import {
  DEFAULT_PAGE_SIZE,
  deactivateCustomer,
  getCustomers,
  updateCustomer,
} from "../../services/customerService";
import { ApiError } from "../../services/apiClient";
import type { CustomerDetailDto, CustomerType } from "../../types/customer";
import {
  CUSTOMER_TYPE_LABEL,
  CUSTOMER_TYPE_OPTIONS,
  toUpdateCustomerDto,
} from "../../types/customer";
import { canManageCustomers } from "../../types/auth";
import { useSession } from "../../hooks/useSession";
import { Pagination } from "../../components/Pagination";
import { Select } from "../../components/Select";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { Button } from "../../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { CustomerDetailModal } from "./CustomerDetailModal";
import { CustomerCreateModal } from "./CustomerCreateModal";
import { CustomerEditModal } from "./CustomerEditModal";

const PAGE_SIZE = DEFAULT_PAGE_SIZE;

const ACTIVE_FILTER_OPTIONS = [
  { value: "active", label: "Activos" },
  { value: "inactive", label: "Inactivos" },
];

function customerDisplayName(customer: CustomerDetailDto): string {
  return customer.type === "Individual"
    ? `${customer.individual?.firstName ?? ""} ${customer.individual?.lastName ?? ""}`.trim()
    : (customer.business?.businessName ?? "");
}

const CustomerList: React.FC = () => {
  const { session } = useSession();
  const canManage = session ? canManageCustomers(session.role) : false;

  const [customers, setCustomers] = useState<CustomerDetailDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [pageError, setPageError] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState<CustomerType | "all">("all");
  const [activeFilter, setActiveFilter] = useState<"active" | "inactive">(
    "active",
  );
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [detailCustomer, setDetailCustomer] =
    useState<CustomerDetailDto | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editCustomer, setEditCustomer] = useState<CustomerDetailDto | null>(
    null,
  );

  const [toggleTarget, setToggleTarget] = useState<CustomerDetailDto | null>(
    null,
  );
  const [isToggling, setIsToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const loadCustomers = async (
    onlyActive: boolean,
    type: CustomerType | undefined,
    pageToLoad: number,
  ) => {
    try {
      setPageError(null);
      setLoading(true);
      const result = await getCustomers(
        onlyActive,
        type,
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

      setCustomers(result.items);
      setTotalCount(result.totalCount);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const type = typeFilter === "all" ? undefined : typeFilter;
    void loadCustomers(activeFilter === "active", type, page);
  }, [typeFilter, activeFilter, page]);

  const handleOpenDetailModal = (customer: CustomerDetailDto) => {
    setDetailCustomer(customer);
    setIsDetailModalOpen(true);
  };

  const handleCloseDetailModal = () => {
    setIsDetailModalOpen(false);
    setDetailCustomer(null);
  };

  const handleCreated = () => {
    setIsCreateModalOpen(false);
    const type = typeFilter === "all" ? undefined : typeFilter;
    void loadCustomers(activeFilter === "active", type, page);
  };

  const handleOpenEditModal = (customer: CustomerDetailDto) => {
    setEditCustomer(customer);
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setEditCustomer(null);
  };

  const handleUpdated = () => {
    handleCloseEditModal();
    const type = typeFilter === "all" ? undefined : typeFilter;
    void loadCustomers(activeFilter === "active", type, page);
  };

  const handleCloseToggleDialog = () => {
    setToggleTarget(null);
    setToggleError(null);
  };

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return;

    try {
      setIsToggling(true);
      setToggleError(null);

      if (toggleTarget.isActive) {
        await deactivateCustomer(toggleTarget.id);
      } else {
        await updateCustomer(
          toggleTarget.id,
          toUpdateCustomerDto({ ...toggleTarget, isActive: true }),
        );
      }

      const type = typeFilter === "all" ? undefined : typeFilter;
      await loadCustomers(activeFilter === "active", type, page);
      handleCloseToggleDialog();
    } catch (err) {
      setToggleError(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al actualizar el cliente.",
      );
    } finally {
      setIsToggling(false);
    }
  };

  if (loading) {
    return <p className="px-4 py-10 text-slate-600">Cargando clientes...</p>;
  }

  if (pageError) {
    return <p className="px-4 py-10 text-red-600">{pageError}</p>;
  }

  return (
    <div className="p-6">
      <div className="mb-2">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Clientes
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Consulta, crea, modifica y filtra cada cliente.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
        <Select
          className="sm:w-56"
          value={typeFilter === "all" ? "all" : typeFilter}
          onChange={(value) => {
            setTypeFilter(value === "all" ? "all" : (value as CustomerType));
            setPage(1);
          }}
          aria-label="Filtrar por tipo"
          options={[
            { value: "all", label: "Filtrar por tipo" },
            ...CUSTOMER_TYPE_OPTIONS,
          ]}
        />

        <Select
          className="sm:w-48"
          value={activeFilter}
          onChange={(value) => {
            setActiveFilter(value as "active" | "inactive");
            setPage(1);
          }}
          aria-label="Filtrar por estado"
          options={ACTIVE_FILTER_OPTIONS}
        />

        {canManage ? (
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-medium text-white transition hover:bg-slate-700"
          >
            <CirclePlus className="size-4" />
            Nuevo cliente
          </button>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {customers.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No se encontraron registros con este filtro
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Nombre
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Tipo
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Correo
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Ciudad
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Estado
                  </th>
                  <th className="w-12 px-3 py-4">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 bg-white">
                {customers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="transition-colors hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                      {customerDisplayName(customer)}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {CUSTOMER_TYPE_LABEL[customer.type]}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                      {customer.email}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                      {customer.city}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {customer.isActive ? "Activo" : "Inactivo"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-3 py-4 text-sm">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Acciones del cliente"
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
                            onClick={() => handleOpenDetailModal(customer)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            <Eye />
                            Ver detalles
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={!canManage}
                            onClick={() => handleOpenEditModal(customer)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            <Pencil />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={!canManage}
                            onClick={() => setToggleTarget(customer)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            {customer.isActive ? <PowerOff /> : <Power />}
                            {customer.isActive ? "Desactivar" : "Reactivar"}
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

      <CustomerDetailModal
        isOpen={isDetailModalOpen}
        customer={detailCustomer}
        onClose={handleCloseDetailModal}
      />

      <CustomerCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreated={handleCreated}
      />

      <CustomerEditModal
        isOpen={isEditModalOpen}
        customer={editCustomer}
        onClose={handleCloseEditModal}
        onUpdated={handleUpdated}
      />

      <ConfirmDialog
        isOpen={toggleTarget !== null}
        title={
          toggleTarget?.isActive ? "Desactivar cliente" : "Reactivar cliente"
        }
        message={
          toggleTarget?.isActive
            ? `¿Deseas desactivar a "${customerDisplayName(toggleTarget)}"? Podrás reactivarlo más adelante sin perder su información.`
            : `¿Deseas reactivar a "${toggleTarget ? customerDisplayName(toggleTarget) : ""}"?`
        }
        confirmLabel={toggleTarget?.isActive ? "Desactivar" : "Reactivar"}
        isConfirming={isToggling}
        onConfirm={handleConfirmToggle}
        onCancel={handleCloseToggleDialog}
      />

      {toggleError ? (
        <p className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 shadow-lg">
          {toggleError}
        </p>
      ) : null}
    </div>
  );
};

export default CustomerList;
