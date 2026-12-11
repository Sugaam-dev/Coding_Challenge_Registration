"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary caught:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080D1B] px-4 text-white">
      <div className="w-full max-w-md rounded-2xl border border-rose-500/30 bg-[#0D152B] p-8 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-white">Something went wrong</h1>
        <p className="mt-2 text-xs text-[#AAB4C8]">
          {error?.message || "An unexpected error occurred while rendering this page."}
        </p>
        {error?.digest && (
          <p className="mt-2 text-[11px] text-[#7D8AA4]">Reference ID: {error.digest}</p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-5 py-2.5 text-xs font-bold text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Try Again
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-5 py-2.5 text-xs font-semibold text-[#AAB4C8] hover:text-white"
          >
            <Home className="h-3.5 w-3.5" /> Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
