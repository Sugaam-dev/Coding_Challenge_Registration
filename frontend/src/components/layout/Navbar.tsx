"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Terminal, ShieldCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const NAV_LINKS = [
  { href: "/about", label: "About" },
  { href: "/challenges", label: "Challenges" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/prizes", label: "Prizes" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({ announcement }: { announcement?: string | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#080D1B]/80 backdrop-blur-xl">
      {announcement && (
        <div className="bg-gradient-to-r from-[#4263FF]/30 via-[#00D4FF]/20 to-[#8B5CF6]/30 border-b border-white/10 px-4 py-1.5 text-center text-xs font-medium text-cyan-200">
          {announcement}
        </div>
      )}
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#4263FF] to-[#00D4FF] shadow-lg shadow-blue-500/25">
            <Terminal className="h-5 w-5 text-white" />
          </div>
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-wider text-white">PMRG</span>
            <span className="block text-[10px] font-medium tracking-widest text-[#00D4FF] uppercase">
              Code for Society
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition-colors ${
                  active ? "text-[#00D4FF]" : "text-[#AAB4C8] hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#AAB4C8] transition hover:border-white/30 hover:text-white"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#00D4FF]" />
            {user ? "Dashboard" : "Participant Login"}
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-4 py-2 text-xs font-bold tracking-wide text-white shadow-lg shadow-[#4263FF]/30 transition hover:brightness-110"
          >
            REGISTER NOW
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle Menu"
          className="inline-flex items-center justify-center rounded-lg border border-white/15 p-2 text-[#AAB4C8] md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-[#080D1B] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#AAB4C8] hover:bg-white/5 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-white/10 pt-3">
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-white/15 px-4 py-2.5 text-center text-sm font-semibold text-white"
              >
                {user ? "Participant Dashboard" : "Participant Login"}
              </Link>
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                className="rounded-lg bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-4 py-2.5 text-center text-sm font-bold text-white"
              >
                REGISTER NOW
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
