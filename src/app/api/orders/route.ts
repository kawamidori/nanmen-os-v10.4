import { NextRequest, NextResponse } from "next/server";
import { createMaterialOrder } from "@/lib/serverDb";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const created = await createMaterialOrder(body);
    return NextResponse.json({ order: created });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Order failed" }, { status: 500 });
  }
}
