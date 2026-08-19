// Mirrors ShipmentTracker.Core/Enums/BranchType.cs — serialized as string
// (JsonStringEnumConverter on BranchDto/CreateBranchDto/UpdateBranchDto).
export type BranchType = "Headquarters" | "Hub" | "SalesPoint" | "PickupPoint";

export const BRANCH_TYPE_LABEL: Record<BranchType, string> = {
  Headquarters: "Sede central",
  Hub: "Centro de distribución",
  SalesPoint: "Punto de venta",
  PickupPoint: "Punto de recolección",
};

export const BRANCH_TYPE_OPTIONS: Array<{ value: BranchType; label: string }> = [
  { value: "Headquarters", label: BRANCH_TYPE_LABEL.Headquarters },
  { value: "Hub", label: BRANCH_TYPE_LABEL.Hub },
  { value: "SalesPoint", label: BRANCH_TYPE_LABEL.SalesPoint },
  { value: "PickupPoint", label: BRANCH_TYPE_LABEL.PickupPoint },
];

// Mirrors ShipmentTracker.Core/Enums/ScheduleDay.cs — serialized as string.
export type ScheduleDay =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

// Canonical Monday->Sunday order — always iterate/render/initialize schedules in this order,
// never in whatever order the backend array happens to arrive in.
export const SCHEDULE_DAY_ORDER: ScheduleDay[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const SCHEDULE_DAY_LABEL: Record<ScheduleDay, string> = {
  Monday: "Lunes",
  Tuesday: "Martes",
  Wednesday: "Miércoles",
  Thursday: "Jueves",
  Friday: "Viernes",
  Saturday: "Sábado",
  Sunday: "Domingo",
};

// Mirrors ShipmentTracker.Core/DTOs/Branches/ScheduleEntryDto.cs (API response shape)
export interface ScheduleEntryDto {
  id: number;
  dayOfWeek: ScheduleDay;
  isClosed: boolean;
  opensAt: string | null;
  closesAt: string | null;
}

// Mirrors ShipmentTracker.Core/DTOs/Branches/ScheduleEntryInputDto.cs (create/update request shape)
export interface ScheduleEntryInputDto {
  dayOfWeek: ScheduleDay | null;
  isClosed: boolean;
  opensAt: string | null;
  closesAt: string | null;
}

// Mirrors ShipmentTracker.Core/DTOs/Branches/BranchDto.cs
export interface BranchDto {
  id: number;
  name: string;
  type: BranchType;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  schedule: ScheduleEntryDto[];
}

// Mirrors ShipmentTracker.Core/DTOs/Branches/CreateBranchDto.cs
export interface CreateBranchDto {
  name: string;
  type: BranchType | null;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  schedule: ScheduleEntryInputDto[];
}

// Mirrors ShipmentTracker.Core/DTOs/Branches/UpdateBranchDto.cs
export interface UpdateBranchDto {
  name: string;
  type: BranchType | null;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  isActive: boolean;
  schedule: ScheduleEntryInputDto[];
}

/** A fresh 7-day schedule with every day unset — starting point for the create form. */
export function buildEmptyWeeklySchedule(): ScheduleEntryInputDto[] {
  return SCHEDULE_DAY_ORDER.map((dayOfWeek) => ({
    dayOfWeek,
    isClosed: false,
    opensAt: null,
    closesAt: null,
  }));
}

/**
 * Maps a fetched branch's schedule down to the create/update input shape, for the edit form.
 * Always returns exactly 7 entries in SCHEDULE_DAY_ORDER, filling any day missing from the
 * source (incomplete/legacy data) with a blank entry — otherwise that day would silently
 * disappear from WeeklyScheduleField instead of being editable, and a reactivate via
 * toUpdateBranchDto would fail the backend's "exactly 7 entries" rule.
 */
export function toScheduleInput(
  schedule: ScheduleEntryDto[],
): ScheduleEntryInputDto[] {
  const byDay = new Map(
    schedule.map(({ dayOfWeek, isClosed, opensAt, closesAt }) => [
      dayOfWeek,
      { dayOfWeek, isClosed, opensAt, closesAt },
    ]),
  );

  return SCHEDULE_DAY_ORDER.map(
    (day) =>
      byDay.get(day) ?? {
        dayOfWeek: day,
        isClosed: false,
        opensAt: null,
        closesAt: null,
      },
  );
}

/** Maps a fetched branch to a ready-to-submit UpdateBranchDto (used by edit and by the
 * one-click reactivate action — see research.md Decision 6). */
export function toUpdateBranchDto(branch: BranchDto): UpdateBranchDto {
  return {
    name: branch.name,
    type: branch.type,
    address: branch.address,
    city: branch.city,
    state: branch.state,
    zipCode: branch.zipCode,
    latitude: branch.latitude,
    longitude: branch.longitude,
    phone: branch.phone,
    isActive: branch.isActive,
    schedule: toScheduleInput(branch.schedule),
  };
}

export interface WeeklyScheduleValidationResult {
  isValid: boolean;
  formError: string | null;
  entryErrors: Partial<Record<ScheduleDay, string>>;
}

/**
 * Mirrors ShipmentTracker.Services/Validators/Branches/CreateBranchDtoValidator.cs +
 * UpdateBranchDtoValidator.cs + ScheduleEntryInputDtoValidator.cs exactly, for immediate
 * client-side feedback (spec SC-002). Does NOT replace server-side validation — see
 * research.md Decision 3.
 */
export function validateWeeklySchedule(
  schedule: ScheduleEntryInputDto[],
): WeeklyScheduleValidationResult {
  const entryErrors: Partial<Record<ScheduleDay, string>> = {};
  let formError: string | null = null;

  if (schedule.length !== 7) {
    formError = "El horario debe tener exactamente 7 entradas, una por día de la semana.";
  } else {
    const days = schedule.map((entry) => entry.dayOfWeek);
    const uniqueDays = new Set(days);
    if (uniqueDays.size !== days.length) {
      formError = "El horario no puede tener días duplicados.";
    }
  }

  for (const entry of schedule) {
    if (!entry.dayOfWeek) continue;

    if (entry.isClosed) {
      if (entry.opensAt || entry.closesAt) {
        entryErrors[entry.dayOfWeek] =
          "Un día marcado como cerrado no puede tener horas de apertura/cierre.";
      }
      continue;
    }

    if (!entry.opensAt || !entry.closesAt) {
      entryErrors[entry.dayOfWeek] =
        "La hora de apertura y cierre son requeridas cuando el día no está cerrado.";
      continue;
    }

    if (entry.opensAt >= entry.closesAt) {
      entryErrors[entry.dayOfWeek] =
        "La hora de apertura debe ser anterior a la hora de cierre.";
    }
  }

  const isValid = formError === null && Object.keys(entryErrors).length === 0;

  return { isValid, formError, entryErrors };
}
