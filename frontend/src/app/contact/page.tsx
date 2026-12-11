"use client";

import React, { useEffect, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { apiFetch } from "@/lib/api";
import { FALLBACK_EVENT, fetchCurrentEvent } from "@/services/eventService";
import { EventConfig } from "@/types";
import { Building2, Loader2, Mail, Phone, Send } from "lucide-react";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactPage() {
  const [event, setEvent] = useState<EventConfig>(FALLBACK_EVENT);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCurrentEvent().then((d) => setEvent(d.event));
  }, []);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 2) errs.name = "Name must be at least 2 characters.";
    if (!EMAIL_RE.test(form.email.trim())) errs.email = "Enter a valid email address.";
    if (form.subject.trim().length < 3) errs.subject = "Subject must be at least 3 characters.";
    if (form.message.trim().length < 10) errs.message = "Message must be at least 10 characters.";
    setFieldErrs(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setStatus(null);
    try {
      await apiFetch("/contact", {
        method: "POST",
        skipRefresh: true,
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject.trim(),
          message: form.message.trim(),
        }),
      });
      setStatus({ type: "ok", text: "Your inquiry has been submitted to PMRG Solutions." });
      setForm({ name: "", email: "", subject: "", message: "" });
      setFieldErrs({});
    } catch (err) {
      setStatus({ type: "err", text: (err as Error).message || "Failed to send message." });
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls = (err?: string) =>
    `mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none ${
      err ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"
    }`;

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event.announcement_banner} />
      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4FF]">Organiser Desk</span>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Contact Us</h1>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="glass-panel card-3d rounded-2xl p-6">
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

          <form onSubmit={handleSubmit} noValidate className="glass-panel rounded-2xl p-6 lg:col-span-7 space-y-4">
            <h2 className="text-xl font-bold text-white">Send a Message</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#AAB4C8]">Your Name * (2–150 chars)</label>
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  placeholder="e.g. Aarav Sharma"
                  value={form.name}
                  onChange={(e) => {
                    setForm({ ...form, name: e.target.value });
                    if (fieldErrs.name) setFieldErrs({ ...fieldErrs, name: "" });
                  }}
                  className={inputCls(fieldErrs.name)}
                />
                {fieldErrs.name && <p className="mt-1 text-xs text-rose-400">{fieldErrs.name}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-[#AAB4C8]">Email Address *</label>
                <input
                  type="email"
                  required
                  maxLength={254}
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={(e) => {
                    setForm({ ...form, email: e.target.value });
                    if (fieldErrs.email) setFieldErrs({ ...fieldErrs, email: "" });
                  }}
                  className={inputCls(fieldErrs.email)}
                />
                {fieldErrs.email && <p className="mt-1 text-xs text-rose-400">{fieldErrs.email}</p>}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB4C8]">Subject * (3–200 chars)</label>
              <input
                required
                minLength={3}
                maxLength={200}
                placeholder="e.g. Question about Team Registration or Payment"
                value={form.subject}
                onChange={(e) => {
                  setForm({ ...form, subject: e.target.value });
                  if (fieldErrs.subject) setFieldErrs({ ...fieldErrs, subject: "" });
                }}
                className={inputCls(fieldErrs.subject)}
              />
              {fieldErrs.subject && <p className="mt-1 text-xs text-rose-400">{fieldErrs.subject}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB4C8]">Message * (10–5000 chars)</label>
              <textarea
                rows={4}
                required
                minLength={10}
                maxLength={5000}
                placeholder="Describe your question or issue clearly (at least 10 characters)..."
                value={form.message}
                onChange={(e) => {
                  setForm({ ...form, message: e.target.value });
                  if (fieldErrs.message) setFieldErrs({ ...fieldErrs, message: "" });
                }}
                className={inputCls(fieldErrs.message)}
              />
              <div className="mt-1 flex justify-between text-[11px]">
                <span className="text-rose-400">{fieldErrs.message || ""}</span>
                <span className="text-[#7D8AA4]">{form.message.trim().length}/5000 chars (min 10)</span>
              </div>
            </div>

            {status && (
              <p
                className={`rounded-lg border px-3 py-2 text-xs ${
                  status.type === "ok"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                }`}
              >
                {status.text}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-3 text-sm font-bold text-white disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Sending Message...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" /> Send Inquiry
                </>
              )}
            </button>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}
