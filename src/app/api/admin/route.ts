import { NextRequest, NextResponse } from "next/server";
import { adminMutateAction, getAdminOverviewData } from "@/lib/serverDb";

export async function GET() {
  try {
    return NextResponse.json(await getAdminOverviewData());
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Admin fetch failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { action, targetId, value } = await req.json();
    return NextResponse.json(await adminMutateAction(action, targetId, value));
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Admin mutation failed" }, { status: 500 });
  }
}
