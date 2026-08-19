// Mirrors ShipmentTracker.Core/Enums/VehicleType.cs — persisted/serialized as string
// (VehicleDto.Type has JsonStringEnumConverter).
export type VehicleType = "Motorcycle" | "Van" | "Truck";

export const VEHICLE_TYPE_LABEL: Record<VehicleType, string> = {
  Motorcycle: "Motocicleta",
  Van: "Camioneta",
  Truck: "Camión",
};

export const VEHICLE_TYPE_OPTIONS: Array<{ value: VehicleType; label: string }> = [
  { value: "Motorcycle", label: VEHICLE_TYPE_LABEL.Motorcycle },
  { value: "Van", label: VEHICLE_TYPE_LABEL.Van },
  { value: "Truck", label: VEHICLE_TYPE_LABEL.Truck },
];

// Mirrors ShipmentTracker.Core/DTOs/Vehicles/VehicleDto.cs
export interface VehicleDto {
  id: number;
  branchId: number;
  plate: string;
  type: VehicleType;
  brand: string;
  model: string;
  year: number;
  maxWeightKg: number;
  isActive: boolean;
  createdAt: string;
}

// Mirrors ShipmentTracker.Core/DTOs/Vehicles/CreateVehicleDto.cs
export interface CreateVehicleDto {
  branchId: number;
  plate: string;
  type: VehicleType | null;
  brand: string;
  model: string;
  year: number;
  maxWeightKg: number;
}

// Mirrors ShipmentTracker.Core/DTOs/Vehicles/UpdateVehicleDto.cs
export interface UpdateVehicleDto {
  branchId: number;
  plate: string;
  type: VehicleType | null;
  brand: string;
  model: string;
  year: number;
  maxWeightKg: number;
  isActive: boolean;
}

/** Maps a fetched vehicle to a ready-to-submit UpdateVehicleDto (used by edit and by the
 * one-click reactivate action — see research.md Decision 6). */
export function toUpdateVehicleDto(vehicle: VehicleDto): UpdateVehicleDto {
  return {
    branchId: vehicle.branchId,
    plate: vehicle.plate,
    type: vehicle.type,
    brand: vehicle.brand,
    model: vehicle.model,
    year: vehicle.year,
    maxWeightKg: vehicle.maxWeightKg,
    isActive: vehicle.isActive,
  };
}
