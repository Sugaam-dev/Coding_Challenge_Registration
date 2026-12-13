"use client";

import { useQuery } from "@tanstack/react-query";
import { CurrentEventPayload, fetchCurrentEvent } from "@/services/eventService";

/** Fetches and caches live event configuration, challenges, tiers, prizes, and FAQs from the backend API. */
export function useCurrentEvent() {
  return useQuery<CurrentEventPayload>({
    queryKey: ["events", "current"],
    queryFn: fetchCurrentEvent,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
}
