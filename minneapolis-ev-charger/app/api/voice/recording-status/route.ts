import { NextRequest, NextResponse } from "next/server";

async function readPayload(request: NextRequest) {
  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return await request.json().catch(() => ({}));
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return {};
  }

  return Object.fromEntries(formData.entries());
}

export async function POST(request: NextRequest) {
  const payload = await readPayload(request);
  console.log("[voice-recording-status]", JSON.stringify(payload));

  return NextResponse.json({ ok: true });
}