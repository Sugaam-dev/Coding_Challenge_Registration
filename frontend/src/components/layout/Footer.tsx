import React from "react";
import Link from "next/link";
import { Terminal } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#060A15] py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#4263FF] to-[#00D4FF]">
                <Terminal className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">PMRG Code for Society Challenge</p>
                <p className="text-xs text-[#00D4FF]">Organised by PMRG Solutions</p>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#AAB4C8]">
              30 Days. Real Problems. Meaningful Innovation. An All-India innovation initiative uniting students,
              engineers, freelancers, and builders to solve practical civic challenges.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#AAB4C8]">
              <li><Link href="/about" className="hover:text-white">About the Event</Link></li>
              <li><Link href="/challenges" className="hover:text-white">Four Challenges</Link></li>
              <li><Link href="/how-it-works" className="hover:text-white">How It Works</Link></li>
              <li><Link href="/prizes" className="hover:text-white">Proposed Prizes</Link></li>
              <li><Link href="/faq" className="hover:text-white">FAQs</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white">Participation</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#AAB4C8]">
              <li><Link href="/register" className="hover:text-white">Register Now</Link></li>
              <li><Link href="/dashboard" className="hover:text-white">Participant Dashboard</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact Organisers</Link></li>
              <li><Link href="/admin/login" className="hover:text-white">Organiser Admin Portal</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-[#AAB4C8] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} PMRG Solutions. PMRG Code for Society Challenge.</p>
          <p>All event dates, venue details, and proposed prize pools remain subject to official announcements.</p>
        </div>
      </div>
    </footer>
  );
}
