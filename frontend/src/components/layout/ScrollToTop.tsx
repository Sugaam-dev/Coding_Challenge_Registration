"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** Resets viewport scroll position immediately to top on route navigation. */
export function ScrollToTop() {
  const pathname = usePathname();
  const prevPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);

  return null;
}
