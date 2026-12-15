"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useCurrentEvent } from "@/hooks/useCurrentEvent";

export function Footer() {
  const { data } = useCurrentEvent();
  const ev = data?.event;
  const socialLinks = Object.entries(ev?.social_links || {}).filter(
    ([, url]) => typeof url === "string" && url.trim() !== ""
  );

  return (
    <footer className="border-t border-white/10 bg-[#060A15] py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px]">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex flex-col items-start">
              <Image
                src="/images/pmrglogo1.png"
                alt="PMRG Solutions Logo"
                width={220}
                height={68}
                className="h-14 w-auto object-contain drop-shadow-[0_0_12px_rgba(0,112,255,0.25)] transition-transform duration-300 hover:scale-105 sm:h-16"
              />
              <p className="mt-2 bg-gradient-to-r from-[#4DA3FF] via-[#0070FF] to-[#60A5FA] bg-clip-text text-xs font-semibold tracking-[0.18em] text-transparent uppercase">
                {ev?.name || "All-India Innovation Code Challenge"}
              </p>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#AAB4C8]">
              {ev?.tagline ? `${ev.tagline} ` : ""}
              {ev?.description ||
                "An All-India innovation initiative uniting students, engineers, freelancers, and builders to solve practical civic challenges."}
            </p>
            {socialLinks.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-3 text-xs">
                {socialLinks.map(([platform, url]) => (
                  <a
                    key={platform}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-medium capitalize text-[#AAB4C8] transition hover:border-[#00D4FF]/40 hover:text-white"
                  >
                    {platform}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#AAB4C8]">
              <li><Link href="/about" className="hover:text-white">About the Event</Link></li>
              <li><Link href="/challenges" className="hover:text-white">Challenges</Link></li>
              <li><Link href="/how-it-works" className="hover:text-white">How It Works</Link></li>
              <li><Link href="/prizes" className="hover:text-white">Proposed Prizes</Link></li>
              <li><Link href="/faq" className="hover:text-white">FAQs</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white">Participation</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#AAB4C8]">
              <li><Link href="/register" className="hover:text-white">Register Now</Link></li>
              <li><Link href="/payment" className="hover:text-white">Fees &amp; Payment</Link></li>
              <li><Link href="/dashboard" className="hover:text-white">Participant Dashboard</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact Organisers</Link></li>
              <li><Link href="/terms" className="hover:text-white">Terms &amp; Conditions</Link></li>
              <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-[#AAB4C8] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {ev?.organiser || "PMRG Solutions"}. {ev?.name || "All-India Innovation Code Challenge"}.</p>
          <p>All event dates, venue details, and proposed prize pools remain subject to official announcements.</p>
        </div>
      </div>
    </footer>
  );
}
