import type { CustomerNameState } from "../hooks/useCustomerNames";

type CustomerNameLabelProps = {
  state: CustomerNameState;
};

/** Renders a resolved customer name, a loading skeleton, or a "not available" fallback — never
 * the raw customer id, per this module's UX requirement (see useCustomerNames). */
export function CustomerNameLabel({ state }: CustomerNameLabelProps) {
  if (state === undefined) {
    return (
      <span
        role="status"
        aria-label="Cargando nombre del cliente"
        className="inline-block h-4 w-28 animate-pulse rounded bg-slate-200 align-middle"
      />
    );
  }

  if (state === null) {
    return <span className="text-slate-400">Cliente no disponible</span>;
  }

  return <>{state}</>;
}
