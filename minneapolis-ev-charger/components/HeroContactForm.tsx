"use client";

import { useRef, useState } from "react";

const TIME_SLOTS = [
  "Morning (8am–12pm)",
  "Afternoon (12pm–5pm)",
  "Evening (5pm–8pm)",
  "Anytime works",
];

const SERVICES = [
  "Level 2 Home Charger Install",
  "Tesla Wall Connector",
  "Panel Upgrade",
  "Garage / Driveway Run",
  "Commercial / Multi-Unit",
  "EV Charger Inspection",
  "Other / Not Sure",
];

const inputCls =
  "w-full rounded-xl border border-white/40 bg-white/20 py-3 pl-9 pr-4 text-sm text-white placeholder-slate-300 outline-none transition focus:border-emerald-400 focus:bg-white/30 focus:ring-1 focus:ring-emerald-400";

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-300" aria-hidden="true">
      {children}
    </span>
  );
}

export default function HeroContactForm() {
  const [step, setStep] = useState<1 | 2>(1);
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [preferredTime, setPreferredTime] = useState("");

  // Step-1 captured values — held in refs so bots never see them submitted
  const nameRef = useRef("");
  const phoneRef = useRef("");

  // Step-2 field refs
  const serviceRef = useRef<HTMLSelectElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  function handleStep1(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    nameRef.current = fd.get("name") as string;
    phoneRef.current = fd.get("phone") as string;
    setStep(2);
  }

  async function handleStep2(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");

    // Honeypot check — if _gotcha is filled a bot submitted
    const fd = new FormData(e.currentTarget);
    if (fd.get("_gotcha")) { setStatus("success"); return; }

    const data = {
      name: nameRef.current,
      phone: phoneRef.current,
      preferred_time: preferredTime,
      service: serviceRef.current?.value ?? "",
      address: addressRef.current?.value ?? "",
      notes: noteRef.current?.value ?? "",
      source_page: typeof window !== "undefined" ? window.location.pathname : "/",
    };

    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      setStatus(res.ok ? "success" : "error");
    } catch {
      setStatus("error");
    }
  }

  /* ── Success state ── */
  if (status === "success") {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-slate-900/90 backdrop-blur-md border border-white/30 px-6 py-10 text-center shadow-2xl">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-400/20 ring-2 ring-emerald-400">
          <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7 text-emerald-300" strokeWidth={2.2} stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
        </span>
        <p className="text-lg font-bold text-white">You're all set, {nameRef.current.split(" ")[0]}!</p>
        <p className="text-sm text-slate-300 max-w-xs">One of our installers will reach out within 2 hours to confirm your free site visit.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-slate-900/85 backdrop-blur-md border border-white/30 shadow-2xl overflow-hidden">

      {/* Step indicator */}
      <div className="flex">
        {[1, 2].map((s) => (
          <div
            key={s}
            className={[
              "h-1 flex-1 transition-all duration-500",
              s <= step ? "bg-emerald-400" : "bg-white/30",
            ].join(" ")}
          />
        ))}
      </div>

      <div className="px-6 py-6 space-y-4">

        {/* ── STEP 1 ── */}
        {step === 1 && (
          <form onSubmit={handleStep1} noValidate className="space-y-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-400 mb-0.5">Free Quote · 2‑Hour Response</p>
              <h2 className="text-xl font-bold text-white leading-snug">Book Your Free Site Visit</h2>
            </div>

            {/* Name */}
            <div className="relative">
              <Icon>
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                  <path d="M10 8a3 3 0 100-6 3 3 0 000 6zM3.465 14.493a1.23 1.23 0 00.41 1.412A9.957 9.957 0 0010 18c2.31 0 4.438-.784 6.131-2.1.43-.333.604-.903.408-1.41a7.002 7.002 0 00-13.074.003z" />
                </svg>
              </Icon>
              <input id="hcf-name" name="name" type="text" required autoComplete="name"
                placeholder="Your name" className={inputCls} />
            </div>

            {/* Phone */}
            <div className="relative">
              <Icon>
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                  <path fillRule="evenodd" d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 006.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 011.767-1.052l3.223.716A1.5 1.5 0 0118 15.352V16.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 012.43 8.326 13.019 13.019 0 012 5V3.5z" clipRule="evenodd" />
                </svg>
              </Icon>
              <input id="hcf-phone" name="phone" type="tel" required autoComplete="tel"
                placeholder="(612) 555-0100" className={inputCls} />
            </div>

            {/* Best time */}
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 000-1.5h-3.25V5z" clipRule="evenodd" />
                </svg>
                Best time to call
              </p>
              <div className="grid grid-cols-2 gap-2">
                {TIME_SLOTS.map((slot) => (
                  <button key={slot} type="button" onClick={() => setPreferredTime(slot)}
                    className={[
                      "rounded-xl border px-3 py-2 text-xs font-semibold text-left transition-all",
                      preferredTime === slot
                        ? "border-emerald-400 bg-emerald-500/30 text-white"
                        : "border-white/40 bg-white/15 text-slate-200 hover:border-emerald-400/60 hover:bg-white/25 hover:text-white",
                    ].join(" ")}>
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit"
              className="w-full rounded-xl py-3.5 text-sm font-bold text-white transition-all"
              style={{ background: "var(--color-cta)" }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "var(--color-cta-hover)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "var(--color-cta)"; }}>
              Next — Tell Us About Your Home →
            </button>

            <p className="text-center text-[11px] text-slate-400">No spam. No obligation. Response in &lt;2 hours.</p>
          </form>
        )}

        {/* ── STEP 2 ── */}
        {step === 2 && (
          <form onSubmit={handleStep2} noValidate className="space-y-4">
            {/* Honeypot — real bots fill this */}
            <div aria-hidden="true" style={{ position: "absolute", left: "-9999px" }}>
              <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" />
            </div>

            <div>
              <button type="button" onClick={() => setStep(1)}
                className="mb-1 flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors">
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
                  <path fillRule="evenodd" d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z" clipRule="evenodd" />
                </svg>
                Back
              </button>
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-400 mb-0.5">One more step</p>
              <h2 className="text-xl font-bold text-white leading-snug">Your Installation Details</h2>
            </div>

            {/* Service */}
            <div className="relative">
              <Icon>
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                  <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                </svg>
              </Icon>
              <select ref={serviceRef} name="service"
                className={inputCls + " appearance-none cursor-pointer"}>
                <option value="">Service needed…</option>
                {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Address */}
            <div className="relative">
              <Icon>
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                  <path fillRule="evenodd" d="M9.69 18.933l.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 00.281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 103 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 002.273 1.765 11.842 11.842 0 00.757.433l.018.008.006.003zM10 11.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z" clipRule="evenodd" />
                </svg>
              </Icon>
              <input ref={addressRef} name="address" type="text" autoComplete="street-address"
                placeholder="Installation address" className={inputCls} />
            </div>

            {/* Notes */}
            <div className="relative">
              <span className="pointer-events-none absolute top-3 left-3 text-slate-400" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                  <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                </svg>
              </span>
              <textarea ref={noteRef} name="notes" rows={3}
                placeholder="Anything we should know? (panel location, garage setup, EV model…)"
                className={inputCls.replace("py-3 pl-9", "py-3 pl-9 resize-none")} />
            </div>

            {status === "error" && (
              <p className="rounded-lg bg-red-500/20 border border-red-400/30 px-3 py-2 text-xs text-red-300">
                Something went wrong — please try again or call us directly.
              </p>
            )}

            <button type="submit" disabled={status === "sending"}
              className="w-full rounded-xl py-3.5 text-sm font-bold text-white transition-all disabled:opacity-70"
              style={{ background: "var(--color-cta)" }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "var(--color-cta-hover)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "var(--color-cta)"; }}>
              {status === "sending" ? (
                <span className="inline-flex items-center justify-center gap-2">
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Sending…
                </span>
              ) : "Get My Free Quote →"}
            </button>

            <p className="text-center text-[11px] text-slate-400">No spam. No obligation. Response in &lt;2 hours.</p>
          </form>
        )}

      </div>
    </div>
  );
}

