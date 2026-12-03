"use client";

import React, { useEffect, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { apiFetch } from "@/lib/api";
import { FALLBACK_EVENT, fetchCurrentEvent } from "@/services/eventService";
import { EventConfig } from "@/types";
import { Building2, Mail, Phone, Send } from "lucide-react";

export default function ContactPage() {
  const [event, setEvent] = useState<EventConfig>(FALLBACK_EVENT);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCurrentEvent().then((d) => setEvent(d.event));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      await apiFetch("/contact", {
        method: "POST",
        skipRefresh: true,
        body: JSON.stringify(form),
      });
      setStatus({ type: "ok", text: "Your inquiry has been submitted to PMRG Solutions." });
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setStatus({ type: "err", text: (err as Error).message || "Failed to send message." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event.announcement_banner} />
      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4FF]">Organiser Desk</span>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Contact Us</h1>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex items-center gap-3">
                <Building2 className="h-5 w-5 text-[#00D4FF]" />
                <div>
                  <p className="text-xs text-[#AAB4C8]">Organiser</p>
                  <p className="text-base font-bold text-white">{event.organiser}</p>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-3">
                <Mail className="h-5 w-5 text-[#4263FF]" />
                <div>
                  <p className="text-xs text-[#AAB4C8]">Official Email</p>
                  <p className="text-sm font-medium text-white">
                    {event.contact_email || "Configurable via Admin Dashboard (not yet published)"}
                  </p>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-3">
                <Phone className="h-5 w-5 text-[#8B5CF6]" />
                <div>
                  <p className="text-xs text-[#AAB4C8]">Phone Number</p>
                  <p className="text-sm font-medium text-white">
                    {event.contact_phone || "Configurable via Admin Dashboard (not yet published)"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 lg:col-span-7 space-y-4">
            <h2 className="text-xl font-bold text-white">Send a Message</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#AAB4C8]">Your Name</label>
                <input
                  required
                  maxLength={150}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#AAB4C8]">Email Address</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB4C8]">Subject</label>
              <input
                required
                maxLength={200}
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB4C8]">Message</label>
              <textarea
                rows={4}
                required
                maxLength={5000}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none"
              />
            </div>
            {status && (
              <div
                className={`rounded-xl border p-3 text-xs ${
                  status.type === "ok"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                    : "border-rose-500/40 bg-rose-500/10 text-rose-200"
                }`}
              >
                {status.text}
              </div>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Sending..." : "Submit Inquiry"}
            </button>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}
