import type { OrderNumberState } from "../hooks/useOrderNumbers";

type OrderNumberLabelProps = {
  state: OrderNumberState;
};

/** Renders a resolved order number, a loading skeleton, or a "not available" fallback — never the
 * raw order id, mirroring CustomerNameLabel's contract for the same reason. */
export function OrderNumberLabel({ state }: OrderNumberLabelProps) {
  if (state === undefined) {
    return (
      <span
        role="status"
        aria-label="Cargando número de orden"
        className="inline-block h-4 w-24 animate-pulse rounded bg-slate-200 align-middle"
      />
    );
  }

  if (state === null) {
    return <span className="text-slate-400">No disponible</span>;
  }

  return <>{state}</>;
}
