import React, { useEffect, useState } from "react";
import {
  createShipment,
  getShipments,
  updateShipmentStatus,
} from "../services/shipmentService";
import type { ShipmentDto, ShipmentStatus } from "../types/shipment";
import { ShipEditModal } from "./ShipEditModal";
import { ShipmentCreateModal } from "./ShipmentCreateModal";

const shipmentStatusLabel: Record<ShipmentStatus, string> = {
  0: "Recolectado",
  1: "En tránsito",
  2: "Entregado",
  3: "Cancelado",
};

const shipmentStatusOptions: Array<{
  value: ShipmentStatus;
  label: string;
}> = [
  { value: 0, label: "Recolectado" },
  { value: 1, label: "En tránsito" },
  { value: 2, label: "Entregado" },
  { value: 3, label: "Cancelado" },
];

const ShipmentList: React.FC = () => {
  const [shipments, setShipments] = useState<ShipmentDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [pageError, setPageError] = useState<string | null>(null);

  const [savingEdit, setSavingEdit] = useState(false);
  const [savingCreate, setSavingCreate] = useState(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState<ShipmentDto | null>(
    null,
  );
  const [selectedStatus, setSelectedStatus] = useState<ShipmentStatus>(0);
  const [editModalError, setEditModalError] = useState<string | null>(null);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [createModalError, setCreateModalError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<ShipmentStatus | "all">(
    "all",
  );

  const loadShipments = async (status?: ShipmentStatus) => {
    try {
      setPageError(null);
      setLoading(true);
      const data = await getShipments(status);
      setShipments(data);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const status = statusFilter === "all" ? undefined : statusFilter;
    void loadShipments(status);
  }, [statusFilter]);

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

  const handleOpenCreateModal = () => {
    setRecipient("");
    setCreateModalError(null);
    setIsCreateModalOpen(true);
  };

  const handleCloseCreateModal = () => {
    setIsCreateModalOpen(false);
    setRecipient("");
    setCreateModalError(null);
  };

  const handleCreateShipment = async () => {
    const trimmedRecipient = recipient.trim();

    if (!trimmedRecipient) {
      setCreateModalError("El nombre del destinatario es obligatorio.");
      return;
    }

    try {
      setSavingCreate(true);
      setCreateModalError(null);

      await createShipment({ recipient: trimmedRecipient });

      await loadShipments(statusFilter === "all" ? undefined : statusFilter);
      handleCloseCreateModal();
    } catch (err) {
      setCreateModalError(
        err instanceof Error ? err.message : "Error desconocido",
      );
    } finally {
      setSavingCreate(false);
    }
  };

  if (loading) {
    return <p className="px-4 py-10 text-slate-600">Cargando envíos...</p>;
  }

  if (pageError) {
    return <p className="px-4 py-10 text-red-600">{pageError}</p>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Lista de Envíos
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Consulta, filtra, crea y actualiza el estado de cada envío.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(
                e.target.value === "all"
                  ? "all"
                  : (Number(e.target.value) as ShipmentStatus),
              )
            }
            className="h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
          >
            <option value="all">Todos los estados</option>
            {shipmentStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
          >
            Nuevo envío
          </button>
        </div>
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
                    Fecha creación
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Acción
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
                        {shipmentStatusLabel[shipment.status]}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                      {new Date(shipment.createdAt).toLocaleDateString()}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(shipment)}
                        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
                      >
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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

      <ShipmentCreateModal
        isOpen={isCreateModalOpen}
        recipient={recipient}
        isSaving={savingCreate}
        errorMessage={createModalError}
        onRecipientChange={setRecipient}
        onClose={handleCloseCreateModal}
        onSave={handleCreateShipment}
      />
    </div>
  );
};

export default ShipmentList;
