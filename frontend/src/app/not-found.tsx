import React from "react";
import Link from "next/link";
import { Compass, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080D1B] px-4 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0D152B] p-8 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#4263FF]/15 text-[#00D4FF]">
          <Compass className="h-6 w-6" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#00D4FF]">404 — Not Found</p>
        <h1 className="mt-2 text-2xl font-extrabold text-white">Page Not Found</h1>
        <p className="mt-2 text-xs text-[#AAB4C8]">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-5 py-2.5 text-xs font-bold text-white"
          >
            <Home className="h-3.5 w-3.5" /> Return Home
          </Link>
          <Link
            href="/challenges"
            className="rounded-xl border border-white/15 px-5 py-2.5 text-xs font-semibold text-[#AAB4C8] hover:text-white"
          >
            View Challenges
          </Link>
        </div>
      </div>
    </div>
  );
}
