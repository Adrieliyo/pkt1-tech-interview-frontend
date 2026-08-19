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
  deactivateBranch,
  getBranches,
  updateBranch,
} from "../../services/branchService";
import { ApiError } from "../../services/apiClient";
import type { BranchDto, BranchType } from "../../types/branch";
import {
  BRANCH_TYPE_LABEL,
  BRANCH_TYPE_OPTIONS,
  toUpdateBranchDto,
} from "../../types/branch";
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
import { BranchDetailModal } from "./BranchDetailModal";
import { BranchEditModal } from "./BranchEditModal";
import { BranchCreateModal } from "./BranchCreateModal";
import { useSession } from "../../hooks/useSession";
import { canManageBranches } from "../../types/auth";

const PAGE_SIZE = DEFAULT_PAGE_SIZE;

const ACTIVE_FILTER_OPTIONS = [
  { value: "active", label: "Activas" },
  { value: "inactive", label: "Inactivas" },
];

const BranchList: React.FC = () => {
  const { session } = useSession();
  const canManage = session ? canManageBranches(session.role) : false;

  const [branches, setBranches] = useState<BranchDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [pageError, setPageError] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState<BranchType | "all">("all");
  const [activeFilter, setActiveFilter] = useState<"active" | "inactive">(
    "active",
  );
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [detailBranch, setDetailBranch] = useState<BranchDto | null>(null);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editBranch, setEditBranch] = useState<BranchDto | null>(null);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [toggleTarget, setToggleTarget] = useState<BranchDto | null>(null);
  const [isToggling, setIsToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const loadBranches = async (
    onlyActive: boolean,
    type: BranchType | undefined,
    pageToLoad: number,
  ) => {
    try {
      setPageError(null);
      setLoading(true);
      const result = await getBranches(onlyActive, type, pageToLoad, PAGE_SIZE);
      const totalPagesForResult = Math.max(
        1,
        Math.ceil(result.totalCount / PAGE_SIZE),
      );

      if (pageToLoad > totalPagesForResult && pageToLoad !== 1) {
        setPage(1);
        return;
      }

      setBranches(result.items);
      setTotalCount(result.totalCount);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const type = typeFilter === "all" ? undefined : typeFilter;
    void loadBranches(activeFilter === "active", type, page);
  }, [typeFilter, activeFilter, page]);

  const handleOpenDetailModal = (branch: BranchDto) => {
    setDetailBranch(branch);
    setIsDetailModalOpen(true);
  };

  const handleCloseDetailModal = () => {
    setIsDetailModalOpen(false);
    setDetailBranch(null);
  };

  const handleOpenEditModal = (branch: BranchDto) => {
    setEditBranch(branch);
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setEditBranch(null);
  };

  const handleBranchSaved = async () => {
    const type = typeFilter === "all" ? undefined : typeFilter;
    await loadBranches(activeFilter === "active", type, page);
    handleCloseEditModal();
  };

  const handleBranchCreated = async () => {
    setIsCreateModalOpen(false);
    const type = typeFilter === "all" ? undefined : typeFilter;
    await loadBranches(activeFilter === "active", type, 1);
    setPage(1);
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
        await deactivateBranch(toggleTarget.id);
      } else {
        await updateBranch(
          toggleTarget.id,
          toUpdateBranchDto({ ...toggleTarget, isActive: true }),
        );
      }

      const type = typeFilter === "all" ? undefined : typeFilter;
      await loadBranches(activeFilter === "active", type, page);
      handleCloseToggleDialog();
    } catch (err) {
      setToggleError(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al actualizar la sucursal.",
      );
    } finally {
      setIsToggling(false);
    }
  };

  if (loading) {
    return <p className="px-4 py-10 text-slate-600">Cargando sucursales...</p>;
  }

  if (pageError) {
    return <p className="px-4 py-10 text-red-600">{pageError}</p>;
  }

  return (
    <div className="p-6">
      <div className="mb-2">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Sucursales
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Consulta, crea, modifica y filtra cada sucursal.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
        <Select
          className="sm:w-56"
          value={typeFilter}
          onChange={(value) => {
            setTypeFilter(value === "all" ? "all" : (value as BranchType));
            setPage(1);
          }}
          aria-label="Filtrar por tipo"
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
            { value: "all", label: "Filtrar por tipo" },
            ...BRANCH_TYPE_OPTIONS,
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
            Nueva sucursal
          </button>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {branches.length === 0 ? (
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
                    Ciudad
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Estado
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
                {branches.map((branch) => (
                  <tr
                    key={branch.id}
                    className="transition-colors hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                      {branch.name}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                      {BRANCH_TYPE_LABEL[branch.type]}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                      {branch.city}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {branch.isActive ? "Activa" : "Inactiva"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                      {new Date(branch.createdAt).toLocaleDateString()}
                    </td>

                    <td className="whitespace-nowrap px-3 py-4 text-sm">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Acciones de la sucursal"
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
                            onClick={() => handleOpenDetailModal(branch)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            <Eye />
                            Ver detalles
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={!canManage}
                            onClick={() => handleOpenEditModal(branch)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            <Pencil />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={!canManage}
                            onClick={() => setToggleTarget(branch)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            {branch.isActive ? <PowerOff /> : <Power />}
                            {branch.isActive ? "Desactivar" : "Reactivar"}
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

      <BranchDetailModal
        isOpen={isDetailModalOpen}
        branch={detailBranch}
        onClose={handleCloseDetailModal}
      />

      <BranchEditModal
        isOpen={isEditModalOpen}
        branch={editBranch}
        onClose={handleCloseEditModal}
        onSaved={handleBranchSaved}
      />

      <BranchCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreated={handleBranchCreated}
      />

      <ConfirmDialog
        isOpen={toggleTarget !== null}
        title={
          toggleTarget?.isActive ? "Desactivar sucursal" : "Reactivar sucursal"
        }
        message={
          toggleTarget?.isActive
            ? `¿Deseas desactivar "${toggleTarget.name}"? Podrás reactivarla más adelante sin perder su información.`
            : `¿Deseas reactivar "${toggleTarget?.name}"?`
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

export default BranchList;
