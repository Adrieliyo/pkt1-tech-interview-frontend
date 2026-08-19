import { useEffect, useSyncExternalStore } from "react";
import { getCustomerById } from "../services/customerService";
import { customerDisplayName } from "../types/customer";

// Module-level cache shared by every component that resolves a customer's display name from its
// id — order list rows, order detail, order edit. A customer's name is stable for the life of the
// page, so caching it indefinitely and deduping concurrent lookups for the same id across
// unrelated components is always safe.
//
// This deliberately avoids the classic per-effect "let cancelled = false; ... return () =>
// cancelled = true" pattern for gating the state update. That pattern is what caused this bug:
// with React 18 StrictMode (main.tsx), every component mounts twice in development to surface
// exactly this class of race — the first effect invocation starts the fetch, its cleanup sets
// `cancelled = true`, and when the real network response arrives it gets silently discarded,
// while a ref-based "already requested" guard prevents the second invocation from ever retrying.
// The fix is architectural: resolved names live in a cache outside any single effect's lifecycle,
// so no invocation can ever invalidate another's in-flight or completed result.
const nameCache = new Map<number, string>();
const failedIds = new Set<number>();
const inFlight = new Map<number, Promise<void>>();
const listeners = new Set<() => void>();
let version = 0;

function notify(): void {
  version++;
  for (const listener of listeners) listener();
}

function resolveCustomerName(id: number): Promise<void> {
  if (nameCache.has(id)) return Promise.resolve();

  const existing = inFlight.get(id);
  if (existing) return existing;

  const request = getCustomerById(id)
    .then((customer) => {
      failedIds.delete(id);
      nameCache.set(id, customerDisplayName(customer) || customer.email);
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
 * `undefined` = still resolving, `null` = resolution failed, otherwise the resolved display name.
 * The raw customer id is never part of this type — callers must render their own loading/error
 * state for the two non-string cases instead of falling back to the id.
 */
export type CustomerNameState = string | null | undefined;

function readState(id: number): CustomerNameState {
  const name = nameCache.get(id);
  if (name !== undefined) return name;
  return failedIds.has(id) ? null : undefined;
}

/** Resolves a single customer id to its display name, sharing the module-level cache with every
 * other consumer of this hook (including useCustomerNames — a customer resolved by the list is
 * instant here too, and vice versa). */
export function useCustomerName(customerId: number | null): CustomerNameState {
  useEffect(() => {
    if (customerId !== null) void resolveCustomerName(customerId);
  }, [customerId]);

  useSyncExternalStore(subscribe, getVersion);

  return customerId === null ? undefined : readState(customerId);
}

/** Resolves a batch of customer ids (e.g. one table page's rows) to their display names. */
export function useCustomerNames(customerIds: number[]): Record<number, CustomerNameState> {
  const idsKey = customerIds.join(",");

  useEffect(() => {
    if (!idsKey) return;
    for (const id of idsKey.split(",").map(Number)) {
      void resolveCustomerName(id);
    }
  }, [idsKey]);

  useSyncExternalStore(subscribe, getVersion);

  const result: Record<number, CustomerNameState> = {};
  for (const id of customerIds) {
    result[id] = readState(id);
  }
  return result;
}

/** Turns a CustomerNameState into a plain string for text contexts (e.g. a modal's subtitle line
 * or a fixed-label field) — never the raw id, per this module's UX requirement. */
export function customerNameLabel(state: CustomerNameState): string {
  if (state === undefined) return "Cargando cliente...";
  if (state === null) return "Cliente no disponible";
  return state;
}
