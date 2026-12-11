"use client";

import React, { createContext, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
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
        return res.user;
      } catch {
        return null;
      }
    },
    retry: false,
    staleTime: 60 * 1000,
  });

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
