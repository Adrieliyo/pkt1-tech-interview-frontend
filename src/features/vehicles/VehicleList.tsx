import React, { useEffect, useState } from "react";
import {
  CirclePlus,
  Eye,
  MoreVertical,
  Pencil,
  Power,
  PowerOff,
} from "lucide-react";
import { getBranches } from "../../services/branchService";
import {
  DEFAULT_PAGE_SIZE,
  deactivateVehicle,
  getVehicles,
  updateVehicle,
} from "../../services/vehicleService";
import { ApiError } from "../../services/apiClient";
import type { BranchDto } from "../../types/branch";
import type { VehicleDto } from "../../types/vehicle";
import { VEHICLE_TYPE_LABEL, toUpdateVehicleDto } from "../../types/vehicle";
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
import { VehicleDetailModal } from "./VehicleDetailModal";
import { VehicleCreateModal } from "./VehicleCreateModal";
import { VehicleEditModal } from "./VehicleEditModal";

const PAGE_SIZE = DEFAULT_PAGE_SIZE;

const ACTIVE_FILTER_OPTIONS = [
  { value: "active", label: "Activos" },
  { value: "inactive", label: "Inactivos" },
];

const VehicleList: React.FC = () => {
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [pageError, setPageError] = useState<string | null>(null);

  const [branches, setBranches] = useState<BranchDto[]>([]);
  const [branchFilter, setBranchFilter] = useState<number | "all">("all");
  const [activeFilter, setActiveFilter] = useState<"active" | "inactive">(
    "active",
  );
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [detailVehicle, setDetailVehicle] = useState<VehicleDto | null>(null);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editVehicle, setEditVehicle] = useState<VehicleDto | null>(null);

  const [toggleTarget, setToggleTarget] = useState<VehicleDto | null>(null);
  const [isToggling, setIsToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const [branchIdsWithVehicles, setBranchIdsWithVehicles] = useState<
    Set<number>
  >(new Set());
  const [branchOptionsRefreshKey, setBranchOptionsRefreshKey] = useState(0);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  useEffect(() => {
    getBranches(true, undefined, 1, 50)
      .then((result) => setBranches(result.items))
      .catch(() => setBranches([]));
  }, []);

  // The backend has no "branches with vehicles" aggregate endpoint, so this is derived
  // client-side from the vehicles that currently exist (active and inactive, up to 50 each —
  // same cap already used elsewhere for select-populating fetches). Re-run whenever a vehicle is
  // created, edited, or its status is toggled, since any of those can change which branches have
  // at least one registered vehicle.
  useEffect(() => {
    Promise.all([
      getVehicles(true, undefined, 1, 50),
      getVehicles(false, undefined, 1, 50),
    ])
      .then(([active, inactive]) => {
        const ids = new Set<number>();
        for (const vehicle of [...active.items, ...inactive.items]) {
          ids.add(vehicle.branchId);
        }
        setBranchIdsWithVehicles(ids);
      })
      .catch(() => setBranchIdsWithVehicles(new Set()));
  }, [branchOptionsRefreshKey]);

  const loadVehicles = async (
    onlyActive: boolean,
    branchId: number | undefined,
    pageToLoad: number,
  ) => {
    try {
      setPageError(null);
      setLoading(true);
      const result = await getVehicles(
        onlyActive,
        branchId,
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

      setVehicles(result.items);
      setTotalCount(result.totalCount);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const branchId = branchFilter === "all" ? undefined : branchFilter;
    void loadVehicles(activeFilter === "active", branchId, page);
  }, [branchFilter, activeFilter, page]);

  const branchNameFor = (branchId: number) =>
    branches.find((branch) => branch.id === branchId)?.name ?? String(branchId);

  const handleOpenDetailModal = (vehicle: VehicleDto) => {
    setDetailVehicle(vehicle);
    setIsDetailModalOpen(true);
  };

  const handleCloseDetailModal = () => {
    setIsDetailModalOpen(false);
    setDetailVehicle(null);
  };

  const handleVehicleCreated = async () => {
    setIsCreateModalOpen(false);
    const branchId = branchFilter === "all" ? undefined : branchFilter;
    await loadVehicles(activeFilter === "active", branchId, 1);
    setPage(1);
    setBranchOptionsRefreshKey((key) => key + 1);
  };

  const handleOpenEditModal = (vehicle: VehicleDto) => {
    setEditVehicle(vehicle);
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setEditVehicle(null);
  };

  const handleVehicleSaved = async () => {
    const branchId = branchFilter === "all" ? undefined : branchFilter;
    await loadVehicles(activeFilter === "active", branchId, page);
    handleCloseEditModal();
    setBranchOptionsRefreshKey((key) => key + 1);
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
        await deactivateVehicle(toggleTarget.id);
      } else {
        await updateVehicle(
          toggleTarget.id,
          toUpdateVehicleDto({ ...toggleTarget, isActive: true }),
        );
      }

      const branchId = branchFilter === "all" ? undefined : branchFilter;
      await loadVehicles(activeFilter === "active", branchId, page);
      handleCloseToggleDialog();
    } catch (err) {
      setToggleError(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al actualizar el vehículo.",
      );
    } finally {
      setIsToggling(false);
    }
  };

  if (loading) {
    return <p className="px-4 py-10 text-slate-600">Cargando vehículos...</p>;
  }

  if (pageError) {
    return <p className="px-4 py-10 text-red-600">{pageError}</p>;
  }

  return (
    <div className="p-6">
      <div className="mb-2">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Vehículos
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Consulta, crea, modifica y filtra cada vehículo de la flota.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
        <Select
          className="sm:w-56"
          value={branchFilter === "all" ? "all" : String(branchFilter)}
          onChange={(value) => {
            setBranchFilter(value === "all" ? "all" : Number(value));
            setPage(1);
          }}
          aria-label="Filtrar por sucursal"
          options={[
            { value: "all", label: "Filtrar por sucursal" },
            ...branches
              .filter((branch) => branchIdsWithVehicles.has(branch.id))
              .map((branch) => ({
                value: String(branch.id),
                label: branch.name,
              })),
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

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-medium text-white transition hover:bg-slate-700"
        >
          <CirclePlus className="size-4" />
          Nuevo vehículo
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {vehicles.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No se encontraron registros con este filtro
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Placa
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Tipo
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Marca / Modelo
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Sucursal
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
                {vehicles.map((vehicle) => (
                  <tr
                    key={vehicle.id}
                    className="transition-colors hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                      {vehicle.plate}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {VEHICLE_TYPE_LABEL[vehicle.type]}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                      {vehicle.brand} {vehicle.model}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                      {branchNameFor(vehicle.branchId)}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {vehicle.isActive ? "Activo" : "Inactivo"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-3 py-4 text-sm">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Acciones del vehículo"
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
                            onClick={() => handleOpenDetailModal(vehicle)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            <Eye />
                            Ver detalles
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleOpenEditModal(vehicle)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            <Pencil />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setToggleTarget(vehicle)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            {vehicle.isActive ? <PowerOff /> : <Power />}
                            {vehicle.isActive ? "Desactivar" : "Reactivar"}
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

      <VehicleDetailModal
        isOpen={isDetailModalOpen}
        vehicle={detailVehicle}
        branchName={detailVehicle ? branchNameFor(detailVehicle.branchId) : ""}
        onClose={handleCloseDetailModal}
      />

      <VehicleCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreated={handleVehicleCreated}
      />

      <VehicleEditModal
        isOpen={isEditModalOpen}
        vehicle={editVehicle}
        onClose={handleCloseEditModal}
        onSaved={handleVehicleSaved}
      />

      <ConfirmDialog
        isOpen={toggleTarget !== null}
        title={
          toggleTarget?.isActive ? "Desactivar vehículo" : "Reactivar vehículo"
        }
        message={
          toggleTarget?.isActive
            ? `¿Deseas desactivar el vehículo "${toggleTarget.plate}"? Podrás reactivarlo más adelante sin perder su información.`
            : `¿Deseas reactivar el vehículo "${toggleTarget?.plate}"?`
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

export default VehicleList;
