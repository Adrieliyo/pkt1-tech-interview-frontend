import React, { useEffect, useState } from "react";
import {
  Eye,
  KeyRound,
  MoreVertical,
  Pencil,
  Power,
  PowerOff,
  UserPlus,
} from "lucide-react";
import { getBranches } from "../../services/branchService";
import {
  DEFAULT_PAGE_SIZE,
  deactivateEmployee,
  getEmployees,
  updateEmployee,
} from "../../services/employeeService";
import { ApiError } from "../../services/apiClient";
import type { BranchDto } from "../../types/branch";
import type { EmployeeDto, EmployeeRole } from "../../types/employee";
import {
  EMPLOYEE_ROLE_LABEL,
  EMPLOYEE_ROLE_OPTIONS,
  toUpdateEmployeeDto,
} from "../../types/employee";
import { canCreateUserAccounts } from "../../types/auth";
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
import { EmployeeDetailModal } from "./EmployeeDetailModal";
import { EmployeeCreateModal } from "./EmployeeCreateModal";
import { EmployeeEditModal } from "./EmployeeEditModal";
import { CreateAccountModal } from "./CreateAccountModal";

const PAGE_SIZE = DEFAULT_PAGE_SIZE;

const ACTIVE_FILTER_OPTIONS = [
  { value: "active", label: "Activos" },
  { value: "inactive", label: "Inactivos" },
];

const EmployeeList: React.FC = () => {
  const { session } = useSession();
  const canCreateAccounts = session
    ? canCreateUserAccounts(session.role)
    : false;

  const [employees, setEmployees] = useState<EmployeeDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [pageError, setPageError] = useState<string | null>(null);

  const [branches, setBranches] = useState<BranchDto[]>([]);
  const [branchFilter, setBranchFilter] = useState<number | "all">("all");
  const [roleFilter, setRoleFilter] = useState<EmployeeRole | "all">("all");
  const [activeFilter, setActiveFilter] = useState<"active" | "inactive">(
    "active",
  );
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [detailEmployee, setDetailEmployee] = useState<EmployeeDto | null>(
    null,
  );

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editEmployee, setEditEmployee] = useState<EmployeeDto | null>(null);

  const [toggleTarget, setToggleTarget] = useState<EmployeeDto | null>(null);
  const [isToggling, setIsToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [accountEmployee, setAccountEmployee] = useState<EmployeeDto | null>(
    null,
  );
  const [accountMessage, setAccountMessage] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  useEffect(() => {
    getBranches(true, undefined, 1, 50)
      .then((result) => setBranches(result.items))
      .catch(() => setBranches([]));
  }, []);

  const loadEmployees = async (
    onlyActive: boolean,
    branchId: number | undefined,
    role: EmployeeRole | undefined,
    pageToLoad: number,
  ) => {
    try {
      setPageError(null);
      setLoading(true);
      const result = await getEmployees(
        onlyActive,
        branchId,
        role,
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

      setEmployees(result.items);
      setTotalCount(result.totalCount);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const branchId = branchFilter === "all" ? undefined : branchFilter;
    const role = roleFilter === "all" ? undefined : roleFilter;
    void loadEmployees(activeFilter === "active", branchId, role, page);
  }, [branchFilter, roleFilter, activeFilter, page]);

  const branchNameFor = (branchId: number) =>
    branches.find((branch) => branch.id === branchId)?.name ?? String(branchId);

  const handleOpenDetailModal = (employee: EmployeeDto) => {
    setDetailEmployee(employee);
    setIsDetailModalOpen(true);
  };

  const handleCloseDetailModal = () => {
    setIsDetailModalOpen(false);
    setDetailEmployee(null);
  };

  const handleEmployeeCreated = async () => {
    setIsCreateModalOpen(false);
    const branchId = branchFilter === "all" ? undefined : branchFilter;
    const role = roleFilter === "all" ? undefined : roleFilter;
    await loadEmployees(activeFilter === "active", branchId, role, 1);
    setPage(1);
  };

  const handleOpenEditModal = (employee: EmployeeDto) => {
    setEditEmployee(employee);
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setEditEmployee(null);
  };

  const handleEmployeeSaved = async () => {
    const branchId = branchFilter === "all" ? undefined : branchFilter;
    const role = roleFilter === "all" ? undefined : roleFilter;
    await loadEmployees(activeFilter === "active", branchId, role, page);
    handleCloseEditModal();
  };

  const handleOpenAccountModal = (employee: EmployeeDto) => {
    setAccountEmployee(employee);
    setIsAccountModalOpen(true);
  };

  const handleCloseAccountModal = () => {
    setIsAccountModalOpen(false);
    setAccountEmployee(null);
  };

  const handleAccountCreated = (employee: EmployeeDto) => {
    setEmployees((current) =>
      current.map((item) =>
        item.id === employee.id ? { ...item, hasAccount: true } : item,
      ),
    );
    setAccountMessage(
      `Cuenta creada para ${employee.firstName} ${employee.lastName}.`,
    );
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
        await deactivateEmployee(toggleTarget.id);
      } else {
        await updateEmployee(
          toggleTarget.id,
          toUpdateEmployeeDto({ ...toggleTarget, isActive: true }),
        );
      }

      const branchId = branchFilter === "all" ? undefined : branchFilter;
      const role = roleFilter === "all" ? undefined : roleFilter;
      await loadEmployees(activeFilter === "active", branchId, role, page);
      handleCloseToggleDialog();
    } catch (err) {
      setToggleError(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al actualizar el empleado.",
      );
    } finally {
      setIsToggling(false);
    }
  };

  if (loading) {
    return <p className="px-4 py-10 text-slate-600">Cargando empleados...</p>;
  }

  if (pageError) {
    return <p className="px-4 py-10 text-red-600">{pageError}</p>;
  }

  return (
    <div className="p-6">
      <div className="mb-2">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Empleados
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Consulta, crea, modifica y filtra cada empleado.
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
            ...branches.map((branch) => ({
              value: String(branch.id),
              label: branch.name,
            })),
          ]}
        />

        <Select
          className="sm:w-56"
          value={roleFilter === "all" ? "all" : roleFilter}
          onChange={(value) => {
            setRoleFilter(value === "all" ? "all" : (value as EmployeeRole));
            setPage(1);
          }}
          aria-label="Filtrar por rol"
          options={[
            { value: "all", label: "Filtrar por rol" },
            ...EMPLOYEE_ROLE_OPTIONS,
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
          <UserPlus className="size-4" />
          Nuevo empleado
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {employees.length === 0 ? (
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
                    Correo
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Rol
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Sucursal
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Estado
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Fecha de contratación
                  </th>
                  <th className="w-12 px-3 py-4">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 bg-white">
                {employees.map((employee) => (
                  <tr
                    key={employee.id}
                    className="transition-colors hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                      {employee.firstName} {employee.lastName}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                      {employee.email}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {EMPLOYEE_ROLE_LABEL[employee.role]}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                      {branchNameFor(employee.branchId)}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {employee.isActive ? "Activo" : "Inactivo"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                      {new Date(employee.hireDate).toLocaleDateString()}
                    </td>

                    <td className="whitespace-nowrap px-3 py-4 text-sm">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Acciones del empleado"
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
                            onClick={() => handleOpenDetailModal(employee)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            <Eye />
                            Ver detalles
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleOpenEditModal(employee)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            <Pencil />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setToggleTarget(employee)}
                            className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                          >
                            {employee.isActive ? <PowerOff /> : <Power />}
                            {employee.isActive ? "Desactivar" : "Reactivar"}
                          </DropdownMenuItem>
                          {canCreateAccounts &&
                          !employee.hasAccount &&
                          employee.isActive ? (
                            <DropdownMenuItem
                              onClick={() => handleOpenAccountModal(employee)}
                              className="gap-2.5 px-2.5 py-2 text-[0.85rem]"
                            >
                              <KeyRound />
                              Crear cuenta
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

      <EmployeeDetailModal
        isOpen={isDetailModalOpen}
        employee={detailEmployee}
        branchName={
          detailEmployee ? branchNameFor(detailEmployee.branchId) : ""
        }
        onClose={handleCloseDetailModal}
      />

      <EmployeeCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreated={handleEmployeeCreated}
      />

      <EmployeeEditModal
        isOpen={isEditModalOpen}
        employee={editEmployee}
        onClose={handleCloseEditModal}
        onSaved={handleEmployeeSaved}
      />

      <CreateAccountModal
        isOpen={isAccountModalOpen}
        employee={accountEmployee}
        onClose={handleCloseAccountModal}
        onCreated={handleAccountCreated}
      />

      <ConfirmDialog
        isOpen={toggleTarget !== null}
        title={
          toggleTarget?.isActive ? "Desactivar empleado" : "Reactivar empleado"
        }
        message={
          toggleTarget?.isActive
            ? `¿Deseas desactivar a "${toggleTarget.firstName} ${toggleTarget.lastName}"? Podrás reactivarlo más adelante sin perder su información.`
            : `¿Deseas reactivar a "${toggleTarget?.firstName} ${toggleTarget?.lastName}"?`
        }
        confirmLabel={toggleTarget?.isActive ? "Desactivar" : "Reactivar"}
        isConfirming={isToggling}
        onConfirm={handleConfirmToggle}
        onCancel={handleCloseToggleDialog}
      />

      {accountMessage ? (
        <p className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">
          {accountMessage}
        </p>
      ) : null}

      {toggleError ? (
        <p className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 shadow-lg">
          {toggleError}
        </p>
      ) : null}
    </div>
  );
};

export default EmployeeList;
