import React, { useEffect, useState } from "react";
import {
  getShipments,
  updateShipmentStatus,
} from "../services/shipmentService";
import type { ShipmentDto, ShipmentStatus } from "../types/shipment";
import { ShipEditModal } from "./ShipEditModal";

const shipmentStatusLabel: Record<ShipmentStatus, string> = {
  0: "Recolectado",
  1: "En tránsito",
  2: "Entregado",
  3: "Cancelado",
};

const ShipmentList: React.FC = () => {
  const [shipments, setShipments] = useState<ShipmentDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState<ShipmentDto | null>(
    null,
  );
  const [selectedStatus, setSelectedStatus] = useState<ShipmentStatus>(0);
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    const fetchShipments = async () => {
      try {
        const data = await getShipments();
        setShipments(data);
      } catch (err) {
        setPageError(err instanceof Error ? err.message : "Error desconocido");
      } finally {
        setLoading(false);
      }
    };

    fetchShipments();
  }, []);

  const handleOpenEditModal = (shipment: ShipmentDto) => {
    setSelectedShipment(shipment);
    setSelectedStatus(shipment.status);
    setModalError(null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedShipment(null);
    setModalError(null);
  };

  const handleSaveStatus = async () => {
    if (!selectedShipment) return;

    try {
      setSaving(true);
      setModalError(null);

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

      handleCloseModal();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error desconocido";
      setModalError(message);
    } finally {
      setSaving(false);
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
      <div className="mb-6">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Lista de Envíos
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Consulta y actualiza el estado de cada envío.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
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
      </div>

      <ShipEditModal
        isOpen={isModalOpen}
        shipment={selectedShipment}
        statusValue={selectedStatus}
        isSaving={saving}
        errorMessage={modalError}
        onStatusChange={setSelectedStatus}
        onClose={handleCloseModal}
        onSave={handleSaveStatus}
      />
    </div>
  );
};

export default ShipmentList;
