"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Menu, X, ShieldCheck } from "lucide-react";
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
  const isHome = pathname === "/";
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    // Hysteresis (enter > 48px, exit < 16px) prevents threshold jitter when scrolling.
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled((prev) => {
        if (!prev && y > 48) return true;
        if (prev && y < 16) return false;
        return prev;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`${isHome ? "fixed inset-x-0 top-0" : "sticky top-0"} z-50 border-b transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300 ease-out ${
        scrolled
          ? "border-white/10 bg-[#080D1B]/88 shadow-lg shadow-black/30 backdrop-blur-xl"
          : isHome
          ? "border-transparent bg-transparent"
          : "border-white/10 bg-[#080D1B]/80 backdrop-blur-xl"
      }`}
    >
      {announcement && (
        <div className="bg-gradient-to-r from-[#4263FF]/30 via-[#00D4FF]/20 to-[#8B5CF6]/30 border-b border-white/10 px-4 py-1.5 text-center text-xs font-medium text-cyan-200">
          {announcement}
        </div>
      )}
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between px-4 transition-[padding] duration-300 ease-out sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1680px] ${
          scrolled ? "py-1.5 sm:py-2" : "py-3 sm:py-4"
        }`}
      >
        <Link href="/" className="group flex items-center leading-none">
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.04 }}
            transition={{ type: "spring", stiffness: 280, damping: 22 }}
            className="relative flex origin-left items-center"
          >
            <Image
              src="/images/pmrglogo1.png"
              alt="PMRG Solutions Logo"
              width={260}
              height={80}
              className={`w-auto object-contain drop-shadow-[0_0_12px_rgba(0,112,255,0.28)] transition-[height] duration-300 ease-out ${
                scrolled ? "h-10 sm:h-11" : "h-16 sm:h-[72px]"
              }`}
              priority
            />
          </motion.div>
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
