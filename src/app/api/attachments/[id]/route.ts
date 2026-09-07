import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const file = db
    .prepare(
      `SELECT attachments.filename, attachments.mime_type, attachments.data FROM attachments
    JOIN notes ON notes.id = attachments.note_id
    WHERE attachments.id = ? AND (notes.user_id = ? OR notes.id IN (SELECT note_id FROM shares WHERE lower(recipient_email) = lower(?)))`,
    )
    .get(id, user.id, user.email) as
    | { filename: string; mime_type: string; data: Buffer }
    | undefined;
  if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mime_type,
      "Content-Disposition": `inline; filename="${file.filename.replaceAll('"', "")}"`,
    },
  });
}
