import React, { useEffect, useState } from "react";
import { getShipments } from "../services/shipmentService";
import type { ShipmentDto } from "../types/shipment";

const ShipmentList: React.FC = () => {
  const [shipments, setShipments] = useState<ShipmentDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const shipmentStatusLabel: Record<number, string> = {
    0: "Recolectado",
    1: "En tránsito",
    2: "Entregado",
    3: "Cancelado",
  };

  useEffect(() => {
    // Función asíncrona dentro del useEffect para llamar a la API
    const fetchShipments = async () => {
      try {
        const data = await getShipments();
        setShipments(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error desconocido");
      } finally {
        setLoading(false);
      }
    };

    fetchShipments();
  }, []);

  if (loading) return <p>Cargando envíos...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;

  return (
    <div>
      <h2>Lista de Envíos</h2>
      <table>
        <thead>
          <tr>
            <th>Guía</th>
            <th>Destinatario</th>
            <th>Estado</th>
            <th>Fecha Creación</th>
          </tr>
        </thead>
        <tbody>
          {shipments.map((shipment) => (
            <tr key={shipment.id}>
              <td>{shipment.trackingNumber}</td>
              <td>{shipment.recipient}</td>
              <td>{shipmentStatusLabel[shipment.status] ?? "Unknown"}</td>
              <td>{new Date(shipment.createdAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ShipmentList;
