import { NextRequest, NextResponse } from "next/server";
import { saveUserWorkspace } from "@/lib/serverDb";

export async function POST(req: NextRequest) {
  try {
    const { username, workspace } = await req.json();
    if (!username || !workspace) return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    return NextResponse.json(await saveUserWorkspace(username, workspace));
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Save failed" }, { status: 500 });
  }
}
