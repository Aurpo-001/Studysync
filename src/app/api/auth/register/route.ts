import { NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import db, { hashPassword } from "@/lib/db";
import { createSession } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      {
        error: "Use a valid name, email and password of at least 8 characters.",
      },
      { status: 400 },
    );
  const id = randomUUID();
  try {
    db.prepare(
      "INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
    ).run(
      id,
      parsed.data.name,
      parsed.data.email.toLowerCase(),
      hashPassword(parsed.data.password),
      new Date().toISOString(),
    );
  } catch {
    return NextResponse.json(
      { error: "An account already exists for this email." },
      { status: 409 },
    );
  }
  await createSession(id);
  return NextResponse.json({ ok: true });
}
