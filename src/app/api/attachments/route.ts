import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const form = await request.formData();
  const noteId = form.get("noteId");
  const file = form.get("file");
  if (typeof noteId !== "string" || !(file instanceof File))
    return NextResponse.json(
      { error: "A note and file are required." },
      { status: 400 },
    );
  if (file.size > 5 * 1024 * 1024)
    return NextResponse.json(
      { error: "Files must be 5 MB or smaller." },
      { status: 413 },
    );
  const allowed = [
    "application/pdf",
    "image/png",
    "image/jpeg",
    "text/plain",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ];
  if (!allowed.includes(file.type))
    return NextResponse.json(
      { error: "Use a PDF, image, text, or PowerPoint file." },
      { status: 415 },
    );
  const note = db
    .prepare("SELECT id FROM notes WHERE id = ? AND user_id = ?")
    .get(noteId, user.id);
  if (!note)
    return NextResponse.json({ error: "Note not found." }, { status: 404 });
  db.prepare(
    "INSERT INTO attachments (id, note_id, filename, mime_type, size, data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  ).run(
    randomUUID(),
    noteId,
    file.name,
    file.type,
    file.size,
    Buffer.from(await file.arrayBuffer()),
    new Date().toISOString(),
  );
  return NextResponse.json({ ok: true });
}
