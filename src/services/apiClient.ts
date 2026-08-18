const API_ROOT = import.meta.env.VITE_API_BASE_URL;

if (!API_ROOT) {
  throw new Error(
    "VITE_API_BASE_URL no está definida. Configura esta variable en tu archivo .env",
  );
}

export const API_BASE_URL = API_ROOT.replace(/\/$/, "");

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

let unauthorizedHandler: (() => void) | null = null;

/**
 * Registered by SessionContext so any service can report a 401 without importing React state
 * directly (services stay framework-agnostic; only SessionContext knows what "unauthorized"
 * should do — clear the session and show the FR-015 expired message).
 */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

/** Throws ApiError for a non-ok response; notifies the registered 401 handler first. */
export async function throwIfNotOk(response: Response): Promise<void> {
  if (response.ok) return;

  if (response.status === 401) {
    unauthorizedHandler?.();
  }

  const message = await getErrorMessage(response);
  throw new ApiError(message, response.status);
}

export async function getErrorMessage(response: Response): Promise<string> {
  const defaultMessage = "Error inesperado al procesar la solicitud";

  try {
    const data = await response.json();

    return (
      data?.detail ||
      data?.title ||
      data?.message ||
      data?.errors?.NewStatus?.[0] ||
      data?.errors?.Status?.[0] ||
      data?.errors?.[0]?.message ||
      (typeof data?.errors?.[0] === "string" ? data.errors[0] : undefined) ||
      defaultMessage
    );
  } catch {
    try {
      const text = await response.text();
      return text || defaultMessage;
    } catch {
      return defaultMessage;
    }
  }
}
