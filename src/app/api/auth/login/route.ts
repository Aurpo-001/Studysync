import { NextResponse } from "next/server";
import { z } from "zod";
import db from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Enter a valid email and password." },
      { status: 400 },
    );
  const user = db
    .prepare(
      "SELECT id, password_hash FROM users WHERE lower(email) = lower(?)",
    )
    .get(parsed.data.email) as
    | { id: string; password_hash: string }
    | undefined;
  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return NextResponse.json(
      { error: "Email or password is incorrect." },
      { status: 401 },
    );
  }
  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
