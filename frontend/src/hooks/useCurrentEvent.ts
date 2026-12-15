"use client";

import { useEffect } from "react";
import { QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";
import { CurrentEventPayload, fetchCurrentEvent } from "@/services/eventService";

const activeQueryClients = new Set<QueryClient>();
let sharedEventSource: EventSource | null = null;

function ensurePublicEventStream(queryClient: QueryClient): () => void {
  activeQueryClients.add(queryClient);

  if (typeof window !== "undefined" && !sharedEventSource) {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL;
    if (apiBase) {
      try {
        const es = new EventSource(`${apiBase}/events/stream`);
        es.addEventListener("update", () => {
          activeQueryClients.forEach((qc) => {
            void qc.invalidateQueries({ queryKey: ["events", "current"] });
            void qc.invalidateQueries({ queryKey: ["challenge"] });
          });
        });
        sharedEventSource = es;
      } catch {
        // Fallback to standard React Query staleTime if EventSource fails
      }
    }
  }

  return () => {
    activeQueryClients.delete(queryClient);
    if (activeQueryClients.size === 0 && sharedEventSource) {
      sharedEventSource.close();
      sharedEventSource = null;
    }
  };
}

export function useCurrentEvent(initialData?: CurrentEventPayload | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    return ensurePublicEventStream(queryClient);
  }, [queryClient]);

  return useQuery<CurrentEventPayload>({
    queryKey: ["events", "current"],
    queryFn: fetchCurrentEvent,
    initialData: initialData ?? undefined,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
}
