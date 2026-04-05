import { NextRequest, NextResponse } from "next/server";
import { siteConfig } from "@/lib/siteConfig";
import { kv } from "@vercel/kv";

const WEBHOOK_URL = process.env.LEAD_WEBHOOK_URL || "";
const FE_API_KEY = process.env.FORWARDEMAIL_API_KEY || "";
const LEAD_NOTIFY_EMAIL = process.env.LEAD_NOTIFY_EMAIL || "";
const KV_ENABLED = !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { name, email, phone, address, service, source_page } = body;
    // Accept both 'message' (contact form) and 'notes' (hero form)
    const message: string = body.message || body.notes || "";

    // Honeypot check — bots fill this hidden field
    if (body._gotcha) {
      return NextResponse.json(
        { success: true, message: "Thank you! We'll contact you shortly." },
        { status: 200 }
      );
    }

    // Validate required fields — email is optional (hero form is phone-only)
    if (!name || !phone) {
      return NextResponse.json(
        { error: "Missing required fields: name, phone" },
        { status: 400 }
      );
    }

    // Basic email validation (only if provided)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email && !emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Invalid email address" },
        { status: 400 }
      );
    }

    // ── Build lead payload ───────────────────────────────────────────
    const siteName = siteConfig.business.name;
    const siteCity = siteConfig.business.address.city;
    const siteUrl = siteConfig.seo.siteUrl;
    const siteEmail = siteConfig.business.email;
    const timestamp = new Date().toISOString();

    const payload = {
      site: siteName,
      city: siteCity,
      site_slug: siteUrl,
      source_page: source_page || "/",
      name,
      email: email || "",
      phone,
      address: address || "",
      service: service || "",
      preferred_time: body.preferred_time || "",
      message,
      timestamp,
    };

    // ── 1. Always log to Vercel function logs (never lost) ───────────
    console.log("[NEW LEAD]", JSON.stringify(payload));

    // ── 2. Forward to Google Sheets webhook (if configured) ──────────
    if (WEBHOOK_URL) {
      try {
        const webhookRes = await fetch(WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!webhookRes.ok) {
          console.error(`[lead-webhook] HTTP ${webhookRes.status}: ${await webhookRes.text().catch(() => "")}`);
        }
      } catch (err) {
        console.error("[lead-webhook] Failed to forward lead:", err);
      }
    }

    // ── 3. Send email notification via Forward Email API ─────────────
    const notifyTo = LEAD_NOTIFY_EMAIL || "";
    if (FE_API_KEY && notifyTo && siteEmail) {
      const domain = siteEmail.split("@")[1];
      const fromAddr = `leads@${domain}`;
      const subject = `🔔 New Lead: ${name} — ${siteName}`;
      const textBody = [
        `New lead from ${siteName} (${siteCity})`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        `Name:    ${name}`,
        `Email:   ${email}`,
        `Phone:   ${phone}`,
        `Address: ${address || "—"}`,
        `Service: ${service || "—"}`,
        `Page:    ${source_page || "/"}`,
        `Time:    ${timestamp}`,
        ``,
        `Message:`,
        message,
        ``,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        `Site: ${siteUrl}`,
      ].join("\n");

      try {
        const emailRes = await fetch("https://api.forwardemail.net/v1/emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${btoa(FE_API_KEY + ":")}`,
          },
          body: JSON.stringify({
            from: `${siteName} Leads <${fromAddr}>`,
            to: notifyTo,
            subject,
            text: textBody,
          }),
        });
        if (!emailRes.ok) {
          console.error(`[lead-email] HTTP ${emailRes.status}: ${await emailRes.text().catch(() => "")}`);
        }
      } catch (err) {
        console.error("[lead-email] Failed to send notification:", err);
      }
    }

    // ── 4. Write to Vercel KV ────────────────────────────────────────
    if (KV_ENABLED) {
      try {
        const citySlug = siteCity.toLowerCase().replace(/\s+/g, "-");
        const leadId = `lead:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        await kv.set(leadId, payload);
        await kv.lpush("leads:all", leadId);
        await kv.lpush(`leads:${citySlug}`, leadId);
      } catch (err) {
        console.error("[lead-kv] Failed to write to KV:", err);
      }
    }

    return NextResponse.json(
      { success: true, message: "Thank you! We'll contact you shortly." },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to process your request. Please try again." },
      { status: 500 }
    );
  }
}
