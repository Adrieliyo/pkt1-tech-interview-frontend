// Mirrors ShipmentTracker.Core/Enums/CustomerType.cs — persisted/serialized as string
// (CustomerDetailDto.Type has JsonStringEnumConverter).
export type CustomerType = "Individual" | "Business";

export const CUSTOMER_TYPE_LABEL: Record<CustomerType, string> = {
  Individual: "Persona física",
  Business: "Persona moral",
};

export const CUSTOMER_TYPE_OPTIONS: Array<{ value: CustomerType; label: string }> = [
  { value: "Individual", label: CUSTOMER_TYPE_LABEL.Individual },
  { value: "Business", label: CUSTOMER_TYPE_LABEL.Business },
];

// Mirrors ShipmentTracker.Core/DTOs/Customers/IndividualDetailDto.cs
export interface IndividualDetailDto {
  firstName: string;
  lastName: string;
  birthDate: string | null;
  governmentId: string;
}

// Mirrors ShipmentTracker.Core/DTOs/Customers/BusinessDetailDto.cs
export interface BusinessDetailDto {
  businessName: string;
  taxId: string;
  legalRepresentative: string;
  industry: string | null;
  creditLimit: number | null;
}

// Mirrors ShipmentTracker.Core/DTOs/Customers/CustomerDetailDto.cs — discriminated union:
// exactly one of `individual`/`business` is populated, matching `type`.
export interface CustomerDetailDto {
  id: number;
  type: CustomerType;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
  individual: IndividualDetailDto | null;
  business: BusinessDetailDto | null;
}

/** Full name for Individual, business name for Business — the label shown wherever a customer's
 * name (not their raw id) should be displayed. */
export function customerDisplayName(customer: CustomerDetailDto): string {
  return customer.type === "Individual"
    ? `${customer.individual?.firstName ?? ""} ${customer.individual?.lastName ?? ""}`.trim()
    : (customer.business?.businessName ?? "");
}

// Mirrors ShipmentTracker.Core/DTOs/Customers/CreateIndividualCustomerDto.cs
export interface CreateIndividualCustomerDto {
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  firstName: string;
  lastName: string;
  birthDate: string | null;
  governmentId: string;
}

// Mirrors ShipmentTracker.Core/DTOs/Customers/CreateBusinessCustomerDto.cs
export interface CreateBusinessCustomerDto {
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  businessName: string;
  taxId: string;
  legalRepresentative: string;
  industry: string | null;
  creditLimit: number | null;
}

// Mirrors ShipmentTracker.Core/DTOs/Customers/UpdateCustomerDto.cs — single shared shape; the
// backend decides which type-specific fields are required/forbidden based on the customer's
// real, immutable, already-persisted type (no Type field here).
export interface UpdateCustomerDto {
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  isActive: boolean;
  firstName: string | null;
  lastName: string | null;
  birthDate: string | null;
  governmentId: string | null;
  businessName: string | null;
  taxId: string | null;
  legalRepresentative: string | null;
  industry: string | null;
  creditLimit: number | null;
}

/** Maps a fetched customer to a ready-to-submit UpdateCustomerDto, populating only the fields
 * matching its real type and nulling out the other type's fields — used by edit and by the
 * one-click reactivate action (research.md Decision 7). */
export function toUpdateCustomerDto(customer: CustomerDetailDto): UpdateCustomerDto {
  const base = {
    email: customer.email,
    phone: customer.phone,
    address: customer.address,
    city: customer.city,
    state: customer.state,
    zipCode: customer.zipCode,
    country: customer.country,
    isActive: customer.isActive,
  };

  if (customer.type === "Individual" && customer.individual) {
    return {
      ...base,
      firstName: customer.individual.firstName,
      lastName: customer.individual.lastName,
      birthDate: customer.individual.birthDate,
      governmentId: customer.individual.governmentId,
      businessName: null,
      taxId: null,
      legalRepresentative: null,
      industry: null,
      creditLimit: null,
    };
  }

  return {
    ...base,
    firstName: null,
    lastName: null,
    birthDate: null,
    governmentId: null,
    businessName: customer.business?.businessName ?? "",
    taxId: customer.business?.taxId ?? "",
    legalRepresentative: customer.business?.legalRepresentative ?? "",
    industry: customer.business?.industry ?? null,
    creditLimit: customer.business?.creditLimit ?? null,
  };
}

// Mirrors CreateIndividualCustomerDtoValidator.cs / UpdateCustomerDtoValidator.cs — official CURP
// shape (18 chars): 4 letters + 6 digits + [H|M] + 5 letters + 1 alphanumeric + 1 digit.
const CURP_PATTERN = /^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/;

// Mirrors CreateBusinessCustomerDtoValidator.cs / UpdateCustomerDtoValidator.cs — official
// persona-moral RFC shape (12 chars): 3 letters + 6 digits + 3 alphanumeric.
const RFC_PATTERN = /^[A-Z]{3}\d{6}[A-Z0-9]{3}$/;

/** Client-side format check only — mirrors the backend's CURP regex for immediate feedback.
 * Uniqueness is never checked here; that's server-only (research.md Decision 5). */
export function validateGovernmentId(value: string): boolean {
  return CURP_PATTERN.test(value);
}

/** Client-side format check only — mirrors the backend's RFC regex for immediate feedback.
 * Uniqueness is never checked here; that's server-only (research.md Decision 5). */
export function validateTaxId(value: string): boolean {
  return RFC_PATTERN.test(value);
}
