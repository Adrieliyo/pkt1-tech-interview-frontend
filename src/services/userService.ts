import type { CreateUserDto, UserSessionDto } from "../types/auth";
import { API_BASE_URL as API_ROOT, ApiError, throwIfNotOk } from "./apiClient";

// UsersController is [Authorize(Roles = Roles.SuperAdmin)] — literal SuperAdmin only, does not
// rely on the role-check bypass used elsewhere. Callers must check canCreateUserAccounts(role)
// before using this service.
const API_BASE_URL = `${API_ROOT}/users`;

export { ApiError };

export const createUserForEmployee = async (
  dto: CreateUserDto,
): Promise<UserSessionDto> => {
  const response = await fetch(API_BASE_URL, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  await throwIfNotOk(response);
  return response.json();
};
