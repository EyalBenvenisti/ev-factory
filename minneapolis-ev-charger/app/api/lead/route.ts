import { NextRequest, NextResponse } from "next/server";
import { siteConfig } from "@/lib/siteConfig";

const WEBHOOK_URL = process.env.LEAD_WEBHOOK_URL || "";
const FE_API_KEY = process.env.FORWARDEMAIL_API_KEY || "";
const LEAD_NOTIFY_EMAIL = process.env.LEAD_NOTIFY_EMAIL || "";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { name, email, phone, address, service, message, source_page } = body;

    // Honeypot spam protection — bots will fill this hidden field
    if (body._gotcha) {
      // Silently accept but discard bot submissions
      return NextResponse.json(
        { success: true, message: "Thank you! We'll contact you shortly." },
        { status: 200 }
      );
    }

    // Validate required fields
    if (!name || !email || !phone || !message) {
      return NextResponse.json(
        { error: "Missing required fields: name, email, phone, message" },
        { status: 400 }
      );
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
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
      email,
      phone,
      address: address || "",
      service: service || "",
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
