"use client";

import { useEffect, useState, useMemo } from "react";

interface Lead {
  id: string;
  site: string;
  city: string;
  site_slug: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  service: string;
  preferred_time: string;
  message: string;
  source_page: string;
  timestamp: string;
}

const CITIES = [
  "All Cities",
  "Minneapolis",
  "Bloomington",
  "Eden Prairie",
  "Edina",
  "Maple Grove",
  "Minnetonka",
  "Plymouth",
  "Richfield",
  "St. Louis Park",
  "Burnsville",
];

export default function DashboardPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cityFilter, setCityFilter] = useState("All Cities");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/leads")
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setLeads(data.leads ?? []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      const matchCity = cityFilter === "All Cities" || l.city === cityFilter;
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        l.name?.toLowerCase().includes(q) ||
        l.email?.toLowerCase().includes(q) ||
        l.phone?.includes(q) ||
        l.service?.toLowerCase().includes(q) ||
        l.message?.toLowerCase().includes(q);
      return matchCity && matchSearch;
    });
  }, [leads, cityFilter, search]);

  const stats = useMemo(() => {
    const bySite: Record<string, number> = {};
    leads.forEach((l) => {
      bySite[l.city] = (bySite[l.city] || 0) + 1;
    });
    return bySite;
  }, [leads]);

  function formatDate(ts: string) {
    if (!ts) return "—";
    const d = new Date(ts);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">⚡</span>
          <div>
            <h1 className="text-white font-bold text-lg leading-none">EV Leads Dashboard</h1>
            <p className="text-gray-400 text-xs mt-0.5">All sites • Real-time</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-gray-400 text-sm">
            <span className="text-white font-medium">{leads.length}</span> total leads
          </span>
          <button
            onClick={() => { setLoading(true); fetch("/api/leads").then(r => r.json()).then(d => { setLeads(d.leads ?? []); setLoading(false); }); }}
            className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-lg transition-colors"
          >
            ↻ Refresh
          </button>
        </div>
      </header>

      <div className="px-6 py-6 max-w-screen-xl mx-auto">
        {/* Stats row */}
        {leads.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
            {Object.entries(stats)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 10)
              .map(([city, count]) => (
                <button
                  key={city}
                  onClick={() => setCityFilter(city === cityFilter ? "All Cities" : city)}
                  className={`rounded-lg px-3 py-2.5 text-left transition-colors border ${
                    cityFilter === city
                      ? "bg-blue-600 border-blue-500 text-white"
                      : "bg-gray-900 border-gray-800 hover:border-gray-600 text-gray-300"
                  }`}
                >
                  <div className="text-lg font-bold text-white">{count}</div>
                  <div className="text-xs truncate">{city}</div>
                </button>
              ))}
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <input
            type="text"
            placeholder="Search name, email, phone, service…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-sm"
          />
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 text-sm"
          >
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          {(cityFilter !== "All Cities" || search) && (
            <button
              onClick={() => { setCityFilter("All Cities"); setSearch(""); }}
              className="text-sm text-gray-400 hover:text-white px-3 py-2 rounded-lg border border-gray-700 hover:border-gray-500 transition-colors"
            >
              Clear
            </button>
          )}
        </div>

        {/* Content */}
        {loading && (
          <div className="text-center py-20 text-gray-500">Loading leads…</div>
        )}
        {error && (
          <div className="bg-red-900/30 border border-red-700 text-red-300 rounded-xl px-5 py-4 text-sm">
            {error}
          </div>
        )}
        {!loading && !error && filtered.length === 0 && (
          <div className="text-center py-20 text-gray-500">
            {leads.length === 0 ? "No leads yet. Submit a contact form to see them here." : "No leads match your filters."}
          </div>
        )}

        {/* Leads table */}
        {!loading && filtered.length > 0 && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800 text-gray-400 text-xs uppercase tracking-wide">
                    <th className="text-left px-4 py-3 font-medium">Date</th>
                    <th className="text-left px-4 py-3 font-medium">Name</th>
                    <th className="text-left px-4 py-3 font-medium">City</th>
                    <th className="text-left px-4 py-3 font-medium">Service</th>
                    <th className="text-left px-4 py-3 font-medium">Phone</th>
                    <th className="text-left px-4 py-3 font-medium">Email</th>
                    <th className="text-left px-4 py-3 font-medium">Page</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((lead) => (
                    <>
                      <tr
                        key={lead.id}
                        onClick={() => setExpandedId(expandedId === lead.id ? null : lead.id)}
                        className="border-b border-gray-800/50 hover:bg-gray-800/40 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3 text-gray-400 whitespace-nowrap">{formatDate(lead.timestamp)}</td>
                        <td className="px-4 py-3 text-white font-medium">{lead.name}</td>
                        <td className="px-4 py-3">
                          <span className="bg-blue-900/40 text-blue-300 border border-blue-800 text-xs px-2 py-0.5 rounded-full">
                            {lead.city}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-300">{lead.service || "—"}</td>
                        <td className="px-4 py-3">
                          <a
                            href={`tel:${lead.phone}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-green-400 hover:text-green-300"
                          >
                            {lead.phone}
                          </a>
                        </td>
                        <td className="px-4 py-3">
                          <a
                            href={`mailto:${lead.email}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-blue-400 hover:text-blue-300"
                          >
                            {lead.email}
                          </a>
                        </td>
                        <td className="px-4 py-3 text-gray-500 text-xs">{lead.source_page || "/"}</td>
                      </tr>
                      {expandedId === lead.id && (
                        <tr key={`${lead.id}-expanded`} className="bg-gray-800/30 border-b border-gray-700">
                          <td colSpan={7} className="px-6 py-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                              {lead.address && (
                                <div>
                                  <div className="text-xs text-gray-500 mb-1">Address</div>
                                  <div className="text-gray-200">{lead.address}</div>
                                </div>
                              )}
                              {lead.preferred_time && (
                                <div>
                                  <div className="text-xs text-gray-500 mb-1">Best Time to Call</div>
                                  <div className="text-gray-200">{lead.preferred_time}</div>
                                </div>
                              )}
                              {lead.email && (
                                <div>
                                  <div className="text-xs text-gray-500 mb-1">Email</div>
                                  <div className="text-gray-200">{lead.email}</div>
                                </div>
                              )}
                              {lead.message && (
                                <div>
                                  <div className="text-xs text-gray-500 mb-1">Message / Notes</div>
                                  <div className="text-gray-200 whitespace-pre-wrap">{lead.message}</div>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3 border-t border-gray-800 text-xs text-gray-500">
              Showing {filtered.length} of {leads.length} leads
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
