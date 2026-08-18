/* eslint-disable react-refresh/only-export-components -- context + provider are intentionally
   co-located (research.md Decision 2); useSession.ts is the consumer-facing export. */
import React, { createContext, useEffect, useState, useCallback } from "react";
import * as authService from "../services/authService";
import { setUnauthorizedHandler } from "../services/apiClient";
import type { LoginDto, UserSessionDto } from "../types/auth";

export type ExpiryReason = "expired";

export interface SessionContextValue {
  session: UserSessionDto | null;
  isLoading: boolean;
  expiryReason: ExpiryReason | null;
  login: (dto: LoginDto) => Promise<void>;
  logout: () => Promise<void>;
  clearSession: (reason?: ExpiryReason) => void;
}

export const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<UserSessionDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [expiryReason, setExpiryReason] = useState<ExpiryReason | null>(null);

  const clearSession = useCallback((reason?: ExpiryReason) => {
    setSession(null);
    setExpiryReason(reason ?? null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => clearSession("expired"));
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let cancelled = false;

    authService
      .me()
      .then((dto) => {
        if (!cancelled) setSession(dto);
      })
      .catch(() => {
        if (!cancelled) setSession(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (dto: LoginDto) => {
    const dtoResult = await authService.login(dto);
    setSession(dtoResult);
    setExpiryReason(null);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setSession(null);
    setExpiryReason(null);
  }, []);

  return (
    <SessionContext.Provider
      value={{ session, isLoading, expiryReason, login, logout, clearSession }}
    >
      {children}
    </SessionContext.Provider>
  );
}
