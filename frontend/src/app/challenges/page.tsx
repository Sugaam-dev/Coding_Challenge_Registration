"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { TiltCard } from "@/components/ui/TiltCard";
import { FALLBACK_CHALLENGES, FALLBACK_EVENT, fetchCurrentEvent } from "@/services/eventService";
import { Challenge, ChallengeCategory, EventConfig } from "@/types";
import { ArrowRight, Check, Search, X } from "lucide-react";

const PAGE_SIZE = 9;

export default function ChallengesPage() {
  const [event, setEvent] = useState<EventConfig>(FALLBACK_EVENT);
  const [challenges, setChallenges] = useState<Challenge[]>(FALLBACK_CHALLENGES);
  const [categories, setCategories] = useState<ChallengeCategory[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [query, setQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    const load = () => {
      fetchCurrentEvent().then((d) => {
        setEvent(d.event);
        setChallenges(d.challenges);
        setCategories(d.categories || []);
      });
    };
    load();
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ch of challenges) {
      const key = (ch.category_slug || ch.sector || "").toLowerCase();
      if (key) counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [challenges]);

  const filteredChallenges = useMemo(() => {
    const q = query.trim().toLowerCase();
    return challenges.filter((ch) => {
      const catMatch =
        selectedCat === "all" ||
        (ch.category_slug || "").toLowerCase() === selectedCat.toLowerCase() ||
        ch.sector.toLowerCase() === selectedCat.toLowerCase();
      if (!catMatch) return false;
      if (!q) return true;
      return (
        ch.title.toLowerCase().includes(q) ||
        ch.code.toLowerCase().includes(q) ||
        ch.sector.toLowerCase().includes(q) ||
        (ch.category_name || "").toLowerCase().includes(q) ||
        ch.problem_statement.toLowerCase().includes(q) ||
        ch.what_to_build.some((w) => w.toLowerCase().includes(q))
      );
    });
  }, [challenges, selectedCat, query]);

  const totalPages = Math.max(1, Math.ceil(filteredChallenges.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedChallenges = filteredChallenges.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleCategoryChange = (slug: string) => {
    setSelectedCat(slug);
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event.announcement_banner} />
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4FF]">
              {challenges.length} Real-World Challenges
            </span>
            <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Problem Tracks
            </h1>
            <p className="mt-3 max-w-2xl text-base text-[#AAB4C8]">
              Select one societal challenge for your Solo entry or Team. Every track includes concrete engineering expectations and a live demonstration test.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#6B7691]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search challenges, codes, skills..."
              className="w-full rounded-xl border border-white/15 bg-[#0D1528] pl-10 pr-9 py-2.5 text-sm text-white placeholder:text-[#6B7691] focus:border-[#00D4FF] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  setPage(1);
                }}
                className="absolute right-3 top-2.5 text-[#6B7691] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {categories.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleCategoryChange("all")}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                selectedCat === "all"
                  ? "bg-[#00D4FF] text-[#080D1B]"
                  : "border border-white/15 bg-white/5 text-[#AAB4C8] hover:text-white"
              }`}
            >
              All ({challenges.length})
            </button>
            {categories.map((cat) => {
              const count = categoryCounts[cat.slug.toLowerCase()] || 0;
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => handleCategoryChange(cat.slug)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    selectedCat === cat.slug
                      ? "bg-[#00D4FF] text-[#080D1B]"
                      : "border border-white/15 bg-white/5 text-[#AAB4C8] hover:text-white"
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>
        )}

        {paginatedChallenges.length === 0 ? (
          <div className="glass-panel mt-10 rounded-2xl p-10 text-center">
            <p className="text-base font-semibold text-white">No challenges match your filter.</p>
            <p className="mt-1 text-sm text-[#AAB4C8]">Try clearing your search or selecting another category.</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCat("all");
                setQuery("");
                setPage(1);
              }}
              className="mt-5 rounded-xl bg-[#4263FF] px-5 py-2 text-xs font-bold text-white hover:bg-[#3353ee]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {paginatedChallenges.map((ch) => {
              const accent = ch.accent_color || "#00D4FF";
              return (
                <TiltCard
                  key={ch.slug}
                  className="glass-panel group relative flex flex-col justify-between overflow-hidden rounded-2xl p-6"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
                        style={{ backgroundColor: `${accent}22`, color: accent }}
                      >
                        {ch.category_name || ch.sector}
                      </span>
                      <span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#AAB4C8]">
                        {ch.code}
                      </span>
                    </div>

                    <h2 className="mt-4 text-xl font-bold text-white group-hover:text-[#00D4FF] transition-colors">
                      {ch.title}
                    </h2>
                    <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#AAB4C8]">
                      {ch.short_summary || ch.problem_statement}
                    </p>

                    <h3 className="mt-5 text-[11px] font-bold uppercase tracking-wider text-white/80">
                      Key Deliverables
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-[#AAB4C8]">
                      {ch.what_to_build.slice(0, 3).map((w) => (
                        <li key={w} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00D4FF]" />
                          <span className="line-clamp-2">{w}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                    <Link
                      href={`/challenges/${ch.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00D4FF] hover:underline"
                    >
                      View Details & Demo <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/register?challenge=${ch.slug}`}
                      className="rounded-lg bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#4263FF]"
                    >
                      Register Track
                    </Link>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-[#AAB4C8]">
            <span>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredChallenges.length)} of{" "}
              {filteredChallenges.length} challenges
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-1.5 font-semibold text-white disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-2">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-1.5 font-semibold text-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
