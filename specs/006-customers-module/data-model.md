# Phase 1 Data Model: Customer Management Module

## New types (`src/types/customer.ts`)

### CustomerType (string literal union, mirrors backend `CustomerType` enum — string-serialized)

```ts
type CustomerType = "Individual" | "Business";
```

`CUSTOMER_TYPE_LABEL: Record<CustomerType, string>` — Spanish display labels ("Persona física",
"Persona moral"), same pattern as `VEHICLE_TYPE_LABEL`/`EMPLOYEE_ROLE_LABEL`.
`CUSTOMER_TYPE_OPTIONS: Array<{ value: CustomerType; label: string }>`, same shape as
`VEHICLE_TYPE_OPTIONS`.

### IndividualDetailDto (mirrors backend `IndividualDetailDto.cs`)

| Field | Type | Notes |
|---|---|---|
| `firstName` | `string` | |
| `lastName` | `string` | |
| `birthDate` | `string \| null` | Date-only, optional |
| `governmentId` | `string` | CURP — unique among Individual customers only |

### BusinessDetailDto (mirrors backend `BusinessDetailDto.cs`)

| Field | Type | Notes |
|---|---|---|
| `businessName` | `string` | |
| `taxId` | `string` | RFC persona moral — unique among Business customers only |
| `legalRepresentative` | `string` | |
| `industry` | `string \| null` | Optional |
| `creditLimit` | `number \| null` | Optional; never negative — backend `decimal`, arrives as a JSON number |

### CustomerDetailDto (mirrors backend `CustomerDetailDto.cs` — discriminated union)

| Field | Type | Notes |
|---|---|---|
| `id` | `number` | |
| `type` | `CustomerType` | Fixed for the life of the record |
| `email` | `string` | Unique across all customers, both types, active or inactive |
| `phone` | `string` | |
| `address` | `string` | |
| `city` | `string` | |
| `state` | `string` | Free text |
| `zipCode` | `string` | |
| `country` | `string` | |
| `isActive` | `boolean` | |
| `createdAt` | `string` | ISO date |
| `updatedAt` | `string \| null` | `null` until the first `PUT` |
| `individual` | `IndividualDetailDto \| null` | Populated only when `type === "Individual"` |
| `business` | `BusinessDetailDto \| null` | Populated only when `type === "Business"` |

### CreateIndividualCustomerDto (mirrors backend `CreateIndividualCustomerDto.cs`)

Base fields (`email`, `phone`, `address`, `city`, `state`, `zipCode`, `country`) — all required,
non-empty strings — plus `firstName`, `lastName` (required), `birthDate` (`string | null`,
optional), `governmentId` (required, CURP format).

### CreateBusinessCustomerDto (mirrors backend `CreateBusinessCustomerDto.cs`)

Same base fields as above, plus `businessName`, `legalRepresentative` (required), `taxId`
(required, RFC format), `industry` (`string | null`, optional), `creditLimit`
(`number | null`, optional, `>= 0` when present).

### UpdateCustomerDto (mirrors backend `UpdateCustomerDto.cs` — single shared shape)

Base fields (all required, same as create) plus `isActive: boolean`, plus **every** type-specific
field from both subtypes as optional: `firstName?`, `lastName?`, `birthDate?`, `governmentId?`,
`businessName?`, `taxId?`, `legalRepresentative?`, `industry?`, `creditLimit?`. The backend decides
which subset is required/forbidden based on the customer's actual persisted type — the frontend's
job is to populate only the fields matching that customer's real type and leave the other
subtype's fields `null`.

### toUpdateCustomerDto (helper — type-aware, unlike the flat `toUpdateXDto` helpers in other modules)

```ts
function toUpdateCustomerDto(customer: CustomerDetailDto): UpdateCustomerDto {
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
    businessName: customer.business!.businessName,
    taxId: customer.business!.taxId,
    legalRepresentative: customer.business!.legalRepresentative,
    industry: customer.business!.industry,
    creditLimit: customer.business!.creditLimit,
  };
}
```

Used by both `CustomerEditModal` (pre-filling the form's submit shape) and the one-click
reactivate row action (research.md Decision 7) — the single place that performs the
`CustomerDetailDto` → `UpdateCustomerDto` conversion, correctly scoping fields by type.

### validateGovernmentId / validateTaxId (client-side format checks — research.md Decision 5)

```ts
const CURP_PATTERN = /^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/;
const RFC_PATTERN = /^[A-Z]{3}\d{6}[A-Z0-9]{3}$/;

function isValidGovernmentId(value: string): boolean {
  return CURP_PATTERN.test(value);
}

function isValidTaxId(value: string): boolean {
  return RFC_PATTERN.test(value);
}
```

## UI state model

### `CustomerList` (page)

| State | Type | Purpose |
|---|---|---|
| `customers` | `CustomerDetailDto[]` | Current page's rows |
| `page` / `totalCount` | `number` | Drives `Pagination` |
| `typeFilter` | `CustomerType \| "all"` | Type filter |
| `activeFilter` | `"active" \| "inactive"` | Status filter (default `"active"`), present from day one (research.md Decision 7) |
| `detailCustomer` | `CustomerDetailDto \| null` | Customer currently shown in `CustomerDetailModal` |
| `editCustomer` | `CustomerDetailDto \| null` | Customer currently shown in `CustomerEditModal` |
| `isCreateModalOpen` | `boolean` | Drives `CustomerCreateModal` |
| `toggleTarget` | `CustomerDetailDto \| null` | Drives the shared `ConfirmDialog` |

### `CustomerForm` (shared by create/edit, research.md Decision 4)

| State | Type | Purpose |
|---|---|---|
| `type` | `CustomerType` | Fixed (from the edited customer) in edit mode; user-selectable in create mode |
| Base fields | `string` per field | One controlled input per shared `CustomerDetailDto` field |
| Individual fields | `string`/`string \| null` | Only rendered/required when `type === "Individual"` |
| Business fields | `string`/`string \| null`/`number \| null` | Only rendered/required when `type === "Business"` |
| `isSaving` / `error` | — | Submit lifecycle, same shape as the other three forms |

## Relationships

```text
Customer (1) ──── (exactly 1 of) IndividualDetailDto | BusinessDetailDto
```

`IndividualDetailDto`/`BusinessDetailDto` have no independent identity outside their parent
customer — always created, read, and replaced as part of that `Customer`'s own create/update
action. No entity in this feature relates to Branches/Employees/Vehicles; `types/customer.ts` is
self-contained, matching the spec's stated scope boundary.
