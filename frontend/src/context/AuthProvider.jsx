import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { AuthContext } from "./AuthContext";
import { getMe, loginRequest, logoutRequest } from "../api/auth";
import {
  REFRESH_KEY,
  clearTokens,
  getAccessToken,
  saveTokens,
} from "../api/axios";

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();

  const [user, setUser] = useState(null);
  // If a token is stored we must ask the API who it belongs to first.
  const [loading, setLoading] = useState(() => Boolean(getAccessToken()));

  // Restore the session on page load.
  useEffect(() => {
    if (!getAccessToken()) return undefined;

    let cancelled = false;

    getMe()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => clearTokens())
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // axios fires this when a session can no longer be refreshed.
  useEffect(() => {
    const handleLogout = () => setUser(null);
    window.addEventListener("lucenate:logout", handleLogout);
    return () => window.removeEventListener("lucenate:logout", handleLogout);
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await loginRequest(email, password);
    saveTokens({ access: data.access, refresh: data.refresh });
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    const refresh = localStorage.getItem(REFRESH_KEY);
    if (refresh) logoutRequest(refresh).catch(() => {});

    clearTokens();
    setUser(null);
    queryClient.clear(); // never show the previous person's cached data
  }, [queryClient]);

  const value = useMemo(
    () => ({ user, loading, login, logout, updateUser: setUser }),
    [user, loading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
