import type { LoginDto, UserSessionDto } from "../types/auth";
import { API_BASE_URL as API_ROOT, ApiError, throwIfNotOk } from "./apiClient";

const API_BASE_URL = `${API_ROOT}/auth`;

export const login = async (dto: LoginDto): Promise<UserSessionDto> => {
  const response = await fetch(`${API_BASE_URL}/login`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });

  await throwIfNotOk(response);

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
