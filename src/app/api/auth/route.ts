import { NextRequest, NextResponse } from "next/server";
import { authenticateUser, registerPerfumer } from "@/lib/serverDb";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, username, password, display_name, email } = body;
    if (action === "register") {
      return NextResponse.json(await registerPerfumer(username || "", display_name || "", email || "", password || ""));
    }
    return NextResponse.json(await authenticateUser(username || "", password || ""));
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Auth failed" }, { status: 401 });
  }
}
