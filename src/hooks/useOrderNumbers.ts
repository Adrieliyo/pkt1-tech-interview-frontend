import { useEffect, useSyncExternalStore } from "react";
import { getOrderById } from "../services/orderService";

// Module-level cache shared by every component that resolves an order's human-readable number
// from its id — currently the Shipments list only, but any future consumer shares the same cache.
// Mirrors useCustomerNames.ts's pattern exactly: useSyncExternalStore instead of a per-effect
// "cancelled" flag, because that flag pattern is unsafe under React StrictMode (the double-invoked
// mount effect's cleanup can discard an already-resolved result from the first invocation before
// it ever reaches state — see useCustomerNames.ts's header comment for the full diagnosis).
const numberCache = new Map<number, string>();
const failedIds = new Set<number>();
const inFlight = new Map<number, Promise<void>>();
const listeners = new Set<() => void>();
let version = 0;

function notify(): void {
  version++;
  for (const listener of listeners) listener();
}

function resolveOrderNumber(id: number): Promise<void> {
  if (numberCache.has(id)) return Promise.resolve();

  const existing = inFlight.get(id);
  if (existing) return existing;

  const request = getOrderById(id)
    .then((order) => {
      failedIds.delete(id);
      numberCache.set(id, order.orderNumber);
    })
    .catch(() => {
      failedIds.add(id);
    })
    .finally(() => {
      inFlight.delete(id);
      notify();
    });

  inFlight.set(id, request);
  return request;
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getVersion(): number {
  return version;
}

/**
 * `undefined` = still resolving, `null` = resolution failed, otherwise the order's number. The
 * raw order id is never part of this type — callers must render their own loading/error state for
 * the two non-string cases instead of falling back to the id.
 */
export type OrderNumberState = string | null | undefined;

function readState(id: number): OrderNumberState {
  const number = numberCache.get(id);
  if (number !== undefined) return number;
  return failedIds.has(id) ? null : undefined;
}

/** Resolves a batch of order ids (e.g. one table page's rows) to their order numbers. Callers
 * should exclude any id that doesn't apply (e.g. a shipment with no order at all) before calling
 * this — that's a distinct "not applicable" state this hook doesn't model. */
export function useOrderNumbers(orderIds: number[]): Record<number, OrderNumberState> {
  const idsKey = orderIds.join(",");

  useEffect(() => {
    if (!idsKey) return;
    for (const id of idsKey.split(",").map(Number)) {
      void resolveOrderNumber(id);
    }
  }, [idsKey]);

  useSyncExternalStore(subscribe, getVersion);

  const result: Record<number, OrderNumberState> = {};
  for (const id of orderIds) {
    result[id] = readState(id);
  }
  return result;
}
