"use client";

import React from "react";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";

export function EventLoadingState({ message = "Loading live challenge data..." }: { message?: string }) {
  return (
    <div className="mx-auto flex max-w-4xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="glass-panel flex flex-col items-center gap-3 rounded-2xl px-8 py-10">
        <Loader2 className="h-8 w-8 animate-spin text-[#00D4FF]" />
        <p className="text-sm font-medium text-[#AAB4C8]">{message}</p>
      </div>
    </div>
  );
}

export function EventErrorState({
  message = "Unable to load live event details from the server.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="glass-panel flex flex-col items-center gap-4 rounded-2xl border border-rose-500/30 p-8">
        <AlertCircle className="h-8 w-8 text-rose-400" />
        <p className="text-sm font-medium text-white">{message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-2 text-xs font-bold text-[#080D1B]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        )}
      </div>
    </div>
  );
}
