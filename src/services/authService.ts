import type { LoginDto, UserSessionDto } from "../types/auth";
import {
  API_BASE_URL as API_ROOT,
  ApiError,
  getErrorMessage,
  throwIfNotOk,
} from "./apiClient";

const API_BASE_URL = `${API_ROOT}/auth`;

// Deliberately does NOT use throwIfNotOk: a 401 here means "wrong credentials", not "your
// session expired" — there is no session yet to expire. Using throwIfNotOk would trigger the
// same global unauthorized handler as an expired session and incorrectly show the "session
// expired" message on top of a plain login failure.
export const login = async (dto: LoginDto): Promise<UserSessionDto> => {
  const response = await fetch(`${API_BASE_URL}/login`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });

  if (!response.ok) {
    const message = await getErrorMessage(response);
    throw new ApiError(message, response.status);
  }

  return response.json();
};

export const logout = async (): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/logout`, {
    method: "POST",
    credentials: "include",
  });

  await throwIfNotOk(response);
};

export const me = async (): Promise<UserSessionDto | null> => {
  const response = await fetch(`${API_BASE_URL}/me`, {
    credentials: "include",
  });

  if (response.status === 401) {
    return null;
  }

  await throwIfNotOk(response);

  return response.json();
};

export { ApiError };
