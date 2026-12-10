import { NextRequest, NextResponse } from "next/server";
import { listPublishedGalaxies, publishGalaxyItem } from "@/lib/serverDb";

export async function GET() {
  try {
    const items = await listPublishedGalaxies();
    return NextResponse.json({ galaxies: items });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const created = await publishGalaxyItem(body);
    return NextResponse.json({ galaxy: created });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Publish failed" }, { status: 500 });
  }
}
