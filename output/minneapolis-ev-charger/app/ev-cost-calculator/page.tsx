"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import { siteConfig } from "@/lib/siteConfig";

// ─── Types ────────────────────────────────────────────────────────────────────
type InstallType = "home" | "garage" | "commercial";
type ChargerLevel = "level1" | "level2_basic" | "level2_premium" | "level2_smart";
type PanelStatus = "ready" | "minor_upgrade" | "full_upgrade";
type Wiring = "short" | "medium" | "long";

interface CalcInputs {
  installType: InstallType;
  chargerLevel: ChargerLevel;
  panelStatus: PanelStatus;
  wiring: Wiring;
  permitRequired: boolean;
  xcelRebate: boolean;
  federalCredit: boolean;
  addOutlet: boolean;
  units: number;
}

interface LineItem {
  label: string;
  low: number;
  high: number;
  note?: string;
}

// ─── Pricing data ─────────────────────────────────────────────────────────────
const CHARGER_COSTS: Record<ChargerLevel, LineItem> = {
  level1:         { label: "Level 1 (120V outlet)",            low: 0,   high: 150,  note: "Uses existing outlet — charger sold separately" },
  level2_basic:   { label: "Level 2 Basic (240V, 32A)",        low: 300, high: 600,  note: "OpenEVSE / JuiceBox 32A" },
  level2_premium: { label: "Level 2 Premium (240V, 48A)",      low: 500, high: 900,  note: "ChargePoint Home Flex / Enel X" },
  level2_smart:   { label: "Level 2 Smart (WiFi + Load Mgmt)", low: 600, high: 1100, note: "Tesla Wall Connector / Wallbox Pulsar Plus" },
};

const PANEL_COSTS: Record<PanelStatus, LineItem> = {
  ready:         { label: "Panel already EV-ready",             low: 0,    high: 0    },
  minor_upgrade: { label: "Minor panel work (breaker / space)", low: 250,  high: 600  },
  full_upgrade:  { label: "Full 200A panel upgrade",            low: 1800, high: 3500 },
};

const WIRING_COSTS: Record<Wiring, LineItem> = {
  short:  { label: "Short run (< 25 ft)",  low: 150, high: 400  },
  medium: { label: "Medium run (25–75 ft)", low: 400, high: 850  },
  long:   { label: "Long run (75+ ft)",    low: 850, high: 1800 },
};

const PERMIT_COST: LineItem = { label: "Permit & inspection",    low: 150, high: 350 };
const OUTLET_COST: LineItem = { label: "Additional 120V outlet", low: 100, high: 250 };
const LABOR_MULTIPLIER     = { home: 1, garage: 1.1, commercial: 1.35 };

const REBATES = {
  xcel:    { label: "Xcel Energy EV Charger Rebate",      amount: 500  },
  federal: { label: "Federal 30C Tax Credit (up to 30%)", amount: 1000 },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
function calcTotal(inputs: CalcInputs) {
  const mult  = LABOR_MULTIPLIER[inputs.installType];
  const units = inputs.installType === "commercial" ? Math.max(1, inputs.units) : 1;

  const items: LineItem[] = [];

  const ch = CHARGER_COSTS[inputs.chargerLevel];
  items.push({ label: ch.label, low: ch.low * units, high: ch.high * units, note: ch.note });

  const laborBase = { short: 200, medium: 350, long: 600 }[inputs.wiring];
  items.push({
    label: "Labor & installation",
    low:  Math.round(laborBase * mult * units),
    high: Math.round(laborBase * 1.6 * mult * units),
  });

  const w = WIRING_COSTS[inputs.wiring];
  items.push({ label: w.label + " (materials)", low: Math.round(w.low * mult * units), high: Math.round(w.high * mult * units) });

  const p = PANEL_COSTS[inputs.panelStatus];
  if (p.low > 0 || p.high > 0) items.push({ label: p.label, low: p.low, high: p.high });

  if (inputs.permitRequired) items.push({ ...PERMIT_COST });
  if (inputs.addOutlet)      items.push({ ...OUTLET_COST });

  const subtotalLow  = items.reduce((s, i) => s + i.low,  0);
  const subtotalHigh = items.reduce((s, i) => s + i.high, 0);

  let savings = 0;
  if (inputs.xcelRebate)    savings += REBATES.xcel.amount;
  if (inputs.federalCredit) savings += Math.min(REBATES.federal.amount, Math.round(subtotalLow * 0.3));

  return {
    items,
    subtotalLow,
    subtotalHigh,
    savings,
    netLow:           Math.max(0, subtotalLow  - savings),
    netHigh:          Math.max(0, subtotalHigh - savings),
    federalEstimate:  Math.min(REBATES.federal.amount, Math.round(subtotalLow * 0.3)),
  };
}

function fmt(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function OptionCard<T extends string>({
  id, label, desc, selected, onSelect,
}: { id: T; label: string; desc?: string; value: T; selected: boolean; onSelect: (v: T) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      className={`group relative w-full text-left rounded-xl border-2 px-4 py-3 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
        selected
          ? "border-primary-500 bg-primary-50 shadow-sm"
          : "border-slate-200 bg-white hover:border-primary-300 hover:shadow-sm"
      }`}
    >
      {selected && (
        <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary-600">
          <svg className="w-3 h-3 text-white" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 6l3 3 5-5" />
          </svg>
        </span>
      )}
      <p className={`font-semibold text-sm pr-6 ${selected ? "text-primary-900" : "text-slate-800"}`}>{label}</p>
      {desc && <p className={`mt-0.5 text-xs leading-relaxed ${selected ? "text-primary-700" : "text-slate-500"}`}>{desc}</p>}
    </button>
  );
}

function StepLabel({ n, label }: { n: number; label: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">{n}</span>
      <h2 className="text-base font-semibold text-slate-900">{label}</h2>
    </div>
  );
}

function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {children}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function EVCostCalculatorPage() {
  const business = siteConfig.business;

  const [inputs, setInputs] = useState<CalcInputs>({
    installType:    "home",
    chargerLevel:   "level2_smart",
    panelStatus:    "ready",
    wiring:         "medium",
    permitRequired: true,
    xcelRebate:     true,
    federalCredit:  true,
    addOutlet:      false,
    units:          1,
  });

  const result = useMemo(() => calcTotal(inputs), [inputs]);

  function set<K extends keyof CalcInputs>(key: K, val: CalcInputs[K]) {
    setInputs((prev) => ({ ...prev, [key]: val }));
  }

  return (
    <div className="page-bg min-h-screen">

      {/* Breadcrumbs */}
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Resources", href: "/rebates-incentives" },
          { label: "EV Cost Calculator", href: "/ev-cost-calculator" },
        ]}
      />

      {/* ── Hero ──────────────────────────────────────────────────────── */}
      <div className="hero-bg px-5 py-14 sm:px-7 sm:py-20 lg:px-10">
        <div className="mx-auto max-w-3xl text-center">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-blue-100">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
            </svg>
            Free Estimate Tool
          </span>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            EV Charger Cost Calculator
          </h1>
          <p className="mt-4 text-lg text-blue-100 max-w-2xl mx-auto">
            Get a realistic Minneapolis-area cost estimate in 60 seconds — with Xcel Energy &amp; federal rebates factored in.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5 text-xs">
            {["2024 Local Labor Rates", "Xcel Energy Rebate", "Federal 30C Credit", "Minneapolis Permit Costs"].map((t) => (
              <span key={t} className="rounded-full bg-white/10 border border-white/20 px-3 py-1 text-blue-100">{t}</span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Main layout ───────────────────────────────────────────────── */}
      <div className="mx-auto w-full max-w-[96rem] px-5 sm:px-7 lg:px-10 py-10">
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">

          {/* ── LEFT: configurator ──────────────────────────────────── */}
          <div className="space-y-5">

            {/* Step 1 */}
            <SectionCard>
              <StepLabel n={1} label="Installation Type" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <OptionCard id="home"       value="home"       label="Home (Indoors)"          desc="Attached garage or living space"       selected={inputs.installType === "home"}       onSelect={(v) => set("installType", v)} />
                <OptionCard id="garage"     value="garage"     label="Detached Garage / Shed"  desc="Separate structure, longer run typical" selected={inputs.installType === "garage"}     onSelect={(v) => set("installType", v)} />
                <OptionCard id="commercial" value="commercial" label="Commercial / Multi-unit" desc="Office, condo, fleet, or retail"        selected={inputs.installType === "commercial"} onSelect={(v) => set("installType", v)} />
              </div>
              {inputs.installType === "commercial" && (
                <div className="mt-4 flex items-center gap-4">
                  <span className="text-sm font-medium text-slate-700">Number of stations:</span>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => set("units", Math.max(1, inputs.units - 1))}
                      className="h-8 w-8 rounded-lg border border-slate-300 bg-white text-slate-700 text-base font-bold hover:border-primary-400 hover:text-primary-700 transition">−</button>
                    <span className="w-8 text-center text-lg font-bold text-primary-700">{inputs.units}</span>
                    <button type="button" onClick={() => set("units", Math.min(20, inputs.units + 1))}
                      className="h-8 w-8 rounded-lg border border-slate-300 bg-white text-slate-700 text-base font-bold hover:border-primary-400 hover:text-primary-700 transition">+</button>
                  </div>
                </div>
              )}
            </SectionCard>

            {/* Step 2 */}
            <SectionCard>
              <StepLabel n={2} label="Charger / Equipment Level" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(Object.keys(CHARGER_COSTS) as ChargerLevel[]).map((key) => (
                  <OptionCard key={key} id={key} value={key}
                    label={CHARGER_COSTS[key].label} desc={CHARGER_COSTS[key].note}
                    selected={inputs.chargerLevel === key} onSelect={(v) => set("chargerLevel", v)} />
                ))}
              </div>
            </SectionCard>

            {/* Step 3 */}
            <SectionCard>
              <StepLabel n={3} label="Electrical Panel Status" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <OptionCard id="ready"         value="ready"         label="Panel Ready"        desc="200A with open breaker slots"       selected={inputs.panelStatus === "ready"}         onSelect={(v) => set("panelStatus", v)} />
                <OptionCard id="minor_upgrade" value="minor_upgrade" label="Minor Work Needed"  desc="Add breaker, sub-panel, or space"   selected={inputs.panelStatus === "minor_upgrade"} onSelect={(v) => set("panelStatus", v)} />
                <OptionCard id="full_upgrade"  value="full_upgrade"  label="Full Panel Upgrade" desc="Upgrade to 200A main service"       selected={inputs.panelStatus === "full_upgrade"}  onSelect={(v) => set("panelStatus", v)} />
              </div>
            </SectionCard>

            {/* Step 4 */}
            <SectionCard>
              <StepLabel n={4} label="Panel-to-Charger Distance" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <OptionCard id="short"  value="short"  label="Short — under 25 ft" desc="Panel is close to install spot"  selected={inputs.wiring === "short"}  onSelect={(v) => set("wiring", v)} />
                <OptionCard id="medium" value="medium" label="Medium — 25–75 ft"   desc="One-story home, typical garage"  selected={inputs.wiring === "medium"} onSelect={(v) => set("wiring", v)} />
                <OptionCard id="long"   value="long"   label="Long — 75+ ft"       desc="Detached structure, multi-story" selected={inputs.wiring === "long"}   onSelect={(v) => set("wiring", v)} />
              </div>
            </SectionCard>

            {/* Step 5 */}
            <SectionCard>
              <StepLabel n={5} label="Add-ons & Rebates" />
              <div className="space-y-2.5">
                {([
                  { key: "permitRequired" as const, label: "Include Permit & Inspection",        sub: "Required by most Minneapolis-area municipalities (+$150–$350)" },
                  { key: "addOutlet"      as const, label: "Add a Standard 120V Outlet Nearby",  sub: "Handy for tools or charger backup (+$100–$250)" },
                  { key: "xcelRebate"    as const, label: "Apply Xcel Energy $500 Rebate",       sub: "Available to Xcel customers — we handle the paperwork" },
                  { key: "federalCredit" as const, label: "Apply Federal 30C Tax Credit (30%)",  sub: "Up to $1,000 for home installs — consult your tax advisor" },
                ] as const).map(({ key, label, sub }) => (
                  <label key={key}
                    className={`flex cursor-pointer items-start gap-3.5 rounded-xl border-2 px-4 py-3 transition-all ${
                      inputs[key]
                        ? "border-accent-400 bg-accent-50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="relative mt-0.5 shrink-0">
                      <input type="checkbox" className="sr-only"
                        checked={inputs[key] as boolean}
                        onChange={(e) => set(key, e.target.checked as CalcInputs[typeof key])}
                      />
                      <div className={`h-5 w-5 rounded-md border-2 transition-colors flex items-center justify-center ${
                        inputs[key] ? "border-accent-500 bg-accent-500" : "border-slate-300 bg-white"
                      }`}>
                        {inputs[key] && (
                          <svg className="w-3 h-3 text-white" viewBox="0 0 12 12" fill="none">
                            <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                    </div>
                    <div>
                      <p className={`font-semibold text-sm ${inputs[key] ? "text-accent-800" : "text-slate-800"}`}>{label}</p>
                      <p className={`text-xs mt-0.5 ${inputs[key] ? "text-accent-700" : "text-slate-500"}`}>{sub}</p>
                    </div>
                  </label>
                ))}
              </div>
            </SectionCard>

          </div>

          {/* ── RIGHT: results ──────────────────────────────────────── */}
          <div>
            <div className="lg:sticky lg:top-6 space-y-4">

              {/* Cost card */}
              <div className="rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden">
                {/* Blue header */}
                <div className="bg-primary-700 px-6 py-5">
                  <p className="text-xs font-semibold uppercase tracking-widest text-blue-200">Estimated Total</p>
                  <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                    <span className="text-4xl font-extrabold text-white">{fmt(result.netLow)}</span>
                    <span className="text-xl font-bold text-blue-200">– {fmt(result.netHigh)}</span>
                  </div>
                  <p className="mt-1 text-xs text-blue-200">After rebates &amp; incentives</p>
                </div>

                <div className="px-6 py-5 space-y-4">
                  {/* Savings badge */}
                  {result.savings > 0 && (
                    <div className="flex items-center gap-3 rounded-xl border border-accent-200 bg-accent-50 px-4 py-3">
                      <div className="shrink-0 flex h-9 w-9 items-center justify-center rounded-full bg-accent-100 border border-accent-200">
                        <svg className="w-4 h-4 text-accent-700" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-accent-800">You save {fmt(result.savings)}</p>
                        <p className="text-xs text-accent-700">via rebates &amp; tax credits</p>
                      </div>
                    </div>
                  )}

                  {/* Before-rebate subtotal */}
                  <div className="flex justify-between items-center text-sm border-t border-slate-100 pt-3">
                    <span className="text-slate-500">Before rebates</span>
                    <span className="font-semibold text-slate-700">{fmt(result.subtotalLow)} – {fmt(result.subtotalHigh)}</span>
                  </div>

                  {/* Line items */}
                  <ul className="space-y-2 text-xs">
                    {result.items.map((item, i) => (
                      <li key={i} className="flex items-start justify-between gap-2">
                        <span className="text-slate-600 leading-relaxed">{item.label}</span>
                        <span className="shrink-0 font-medium text-slate-800 tabular-nums">
                          {item.low === item.high ? fmt(item.low) : `${fmt(item.low)}–${fmt(item.high)}`}
                        </span>
                      </li>
                    ))}
                    {inputs.xcelRebate && (
                      <li className="flex items-start justify-between gap-2 border-t border-slate-100 pt-2">
                        <span className="text-accent-700 font-medium">Xcel Energy Rebate</span>
                        <span className="shrink-0 font-bold text-accent-700 tabular-nums">−{fmt(REBATES.xcel.amount)}</span>
                      </li>
                    )}
                    {inputs.federalCredit && (
                      <li className="flex items-start justify-between gap-2">
                        <span className="text-accent-700 font-medium">Federal 30C Credit (est.)</span>
                        <span className="shrink-0 font-bold text-accent-700 tabular-nums">−{fmt(result.federalEstimate)}</span>
                      </li>
                    )}
                  </ul>

                  {/* CTAs */}
                  <div className="border-t border-slate-100 pt-4 space-y-2.5">
                    <Link href="/contact" className="btn-primary block w-full text-center">
                      Get My Free Quote — Same-Day Response
                    </Link>
                    <a href={`tel:${business.phone.replace(/[^\d+]/g, "")}`}
                      className="btn-ghost flex items-center justify-center gap-2 w-full">
                      <svg className="w-4 h-4 shrink-0 text-accent-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                      </svg>
                      {business.phone}
                    </a>
                  </div>

                  <p className="text-[10px] leading-5 text-slate-400">
                    Estimates reflect typical Minneapolis-area labor &amp; material costs (2024). Actual quotes may vary. Rebate eligibility subject to Xcel Energy and IRS rules.
                  </p>
                </div>
              </div>

              {/* Rebate info card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-primary-700">Available Savings</p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 shrink-0 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center">
                      <svg className="w-4 h-4 text-orange-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Xcel Energy Rebate — $500</p>
                      <p className="text-xs text-slate-500">For qualifying Level 2 chargers</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 shrink-0 rounded-xl bg-primary-50 border border-primary-200 flex items-center justify-center">
                      <svg className="w-4 h-4 text-primary-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Federal 30C Credit — 30%</p>
                      <p className="text-xs text-slate-500">Up to $1,000 for home installs</p>
                    </div>
                  </div>
                </div>
                <Link href="/rebates-incentives"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-800 transition mt-1">
                  See all rebates &amp; incentives
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </Link>
              </div>

            </div>
          </div>
        </div>

        {/* ── FAQ grid ──────────────────────────────────────────────── */}
        <section className="mt-16" aria-labelledby="calc-faq-heading">
          <h2 id="calc-faq-heading" className="text-2xl font-bold text-slate-900 mb-6">Common Cost Questions</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { q: "What's the average EV charger installation cost in Minneapolis?", a: "Most Minneapolis homeowners pay $800–$2,200 for a Level 2 charger installation including labor, materials, and permit. A panel upgrade can add $1,800–$3,500 if needed." },
              { q: "Does Xcel Energy offer a rebate for EV charger installation?",    a: "Yes — Xcel Energy currently offers a $500 rebate for qualifying Level 2 EV charger installations. We handle the rebate application as part of every install." },
              { q: "Can I claim a federal tax credit for EV charger installation?",   a: "Yes. The federal Section 30C Alternative Fuel Vehicle Refueling Credit covers 30% of installation costs (up to $1,000 for individuals). Consult your tax advisor for eligibility." },
              { q: "Do I need a permit to install an EV charger in Minneapolis?",     a: "Yes, virtually all 240V EV charger installations require an electrical permit and inspection in Minneapolis. We manage the entire permit process." },
              { q: "How long does an EV charger installation take?",                  a: "Most residential installations take 3–6 hours. If a panel upgrade is needed it may take a full day. We aim for same-day or next-day scheduling." },
              { q: "What's the difference between Level 1 and Level 2 installation cost?", a: "Level 1 (120V) typically costs $0–$150 since it uses an existing outlet. Level 2 (240V) costs $800–$2,000 all-in including hardware, labor, and permit." },
            ].map(({ q, a }) => (
              <div key={q} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold text-primary-800 mb-2">{q}</p>
                <p className="text-sm text-slate-600 leading-relaxed">{a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Bottom CTA ────────────────────────────────────────────── */}
        <div className="mt-14 cta-block-bg rounded-3xl p-8 sm:p-10 text-center">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">Ready for an Exact Quote?</h2>
          <p className="mt-3 text-blue-100 max-w-xl mx-auto">
            Our calculator gives you a solid ballpark — but every home is different.
            Get a precise, no-obligation quote from a licensed Minneapolis electrician in under 2 hours.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <Link href="/contact"
              className="rounded-xl bg-white px-8 py-3.5 text-sm font-bold text-primary-800 transition hover:bg-blue-50 shadow-lg">
              Get My Free Quote
            </Link>
            <Link href="/rebates-incentives"
              className="rounded-xl border border-white/30 bg-white/10 px-8 py-3.5 text-sm font-semibold text-white transition hover:bg-white/20">
              Explore All Rebates
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
