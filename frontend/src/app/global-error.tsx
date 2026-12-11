"use client";

import React, { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error boundary caught:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#080D1B] px-4 text-white font-sans">
        <div className="w-full max-w-md rounded-2xl border border-rose-500/30 bg-[#0D152B] p-8 text-center shadow-2xl">
          <h1 className="text-xl font-bold text-white">Critical Application Error</h1>
          <p className="mt-2 text-xs text-[#AAB4C8]">
            {error?.message || "A critical error occurred. Please reload or try again."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-xl bg-[#4263FF] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#3451DC]"
            >
              Reload Page
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
