import { NextResponse } from "next/server";

const FORWARD_TO_PHONE = normalizePhone(process.env.FORWARD_TO_PHONE || "");
const VOICE_RECORDING_ANNOUNCEMENT = (process.env.VOICE_RECORDING_ANNOUNCEMENT || "").trim();

function normalizePhone(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }

  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) {
    return trimmed;
  }
  if (digits.length === 10) {
    return `+1${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+${digits}`;
  }
  return trimmed;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function buildVoiceResponse(): string {
  if (!FORWARD_TO_PHONE) {
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      "<Response>",
      "  <Say>We are unable to connect your call at this time.</Say>",
      "  <Hangup />",
      "</Response>",
    ].join("\n");
  }

  const xmlLines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    "<Response>",
  ];

  if (VOICE_RECORDING_ANNOUNCEMENT) {
    xmlLines.push(`  <Say>${escapeXml(VOICE_RECORDING_ANNOUNCEMENT)}</Say>`);
  }

  xmlLines.push(
    `  <Dial answerOnBridge="true" record="record-from-answer-dual" recordingTrack="both" recordingStatusCallback="/api/voice/recording-status" recordingStatusCallbackMethod="POST">${escapeXml(FORWARD_TO_PHONE)}</Dial>`,
  );
  xmlLines.push("</Response>");

  return xmlLines.join("\n");
}

function xmlResponse(): NextResponse {
  return new NextResponse(buildVoiceResponse(), {
    status: 200,
    headers: {
      "Content-Type": "text/xml; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function GET() {
  return xmlResponse();
}

export async function POST() {
  return xmlResponse();
}