import { NextResponse } from "next/server";

const KV_URL = process.env.KV_REST_API_URL!;
const KV_TOKEN = process.env.KV_REST_API_TOKEN!;

async function kvFetch(command: string[]) {
  const res = await fetch(`${KV_URL}/${command.map(encodeURIComponent).join("/")}`, {
    headers: { Authorization: `Bearer ${KV_TOKEN}` },
    cache: "no-store",
  });
  const json = await res.json();
  return json.result;
}

export async function GET() {
  try {
    if (!KV_URL || !KV_TOKEN) {
      return NextResponse.json({ error: "KV not configured" }, { status: 500 });
    }

    // Fetch all lead IDs (most recent first)
    const ids: string[] = (await kvFetch(["lrange", "leads:all", "0", "-1"])) ?? [];

    if (!ids || ids.length === 0) {
      return NextResponse.json({ leads: [], total: 0 });
    }

    // Fetch each lead object
    const leads = await Promise.all(
      ids.map(async (id) => {
        const val = await kvFetch(["get", id]);
        if (!val) return null;
        const data = typeof val === "string" ? JSON.parse(val) : val;
        return { id, ...data };
      })
    );

    const validLeads = leads.filter(Boolean);
    return NextResponse.json({ leads: validLeads, total: validLeads.length });
  } catch (err) {
    console.error("[dashboard-api] KV error:", err);
    return NextResponse.json({ error: "Failed to fetch leads" }, { status: 500 });
  }
}
