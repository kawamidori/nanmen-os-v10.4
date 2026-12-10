import { NextRequest, NextResponse } from "next/server";
import { recordTelemetryEvent } from "@/lib/serverDb";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    await recordTelemetryEvent(body);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false });
  }
}
