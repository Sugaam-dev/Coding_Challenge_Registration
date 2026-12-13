"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiFetch, keepAliveSession, markSessionRefreshed } from "@/lib/api";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { User } from "@/types";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  refetchUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: true,
  refetchUser: async () => {},
  logout: async () => {},
});

function AuthProviderInner({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const router = useRouter();

  const { data: user, isLoading, refetch } = useQuery<User | null>({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      try {
        const res = await apiFetch<{ user: User }>("/auth/me");
        markSessionRefreshed(false);
        return res.user;
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          return null;
        }
        throw err;
      }
    },
    retry: (failureCount, err) => {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) return false;
      return failureCount < 2;
    },
    staleTime: 60 * 1000,
  });

  // Proactively keep authenticated participant sessions warm before the 15m access JWT expires.
  useEffect(() => {
    if (!user) return;
    const ping = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        void keepAliveSession(false);
      }
    };
    const interval = window.setInterval(ping, 5 * 60 * 1000);
    document.addEventListener("visibilitychange", ping);
    window.addEventListener("focus", ping);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", ping);
      window.removeEventListener("focus", ping);
    };
  }, [user]);

  const refetchUser = async () => {
    await refetch();
  };

  const logout = async () => {
    await apiFetch("/auth/logout", { method: "POST", skipRefresh: true }).catch(() => {});
    qc.setQueryData(["auth", "me"], null);
    qc.removeQueries({ queryKey: ["registrations"] });
    router.replace("/");
  };

  return (
    <AuthContext.Provider value={{ user: user ?? null, isLoading, refetchUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProviderInner>{children}</AuthProviderInner>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
