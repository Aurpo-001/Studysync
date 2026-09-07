import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import type {
  Attachment,
  Course,
  Message,
  Note,
  Notification,
  Workspace,
} from "@/lib/types";

export const runtime = "nodejs";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("course.create"),
    name: z.string().trim().min(2).max(80),
    code: z.string().trim().min(2).max(16),
    description: z.string().trim().max(240).default(""),
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
  }),
  z.object({ action: z.literal("course.delete"), id: z.string().uuid() }),
  z.object({
    action: z.literal("note.create"),
    courseId: z.string().uuid().nullable(),
    title: z.string().trim().min(2).max(120),
    content: z.string().trim().min(1).max(30000),
    tags: z.array(z.string().trim().min(1).max(24)).max(8),
    source: z.enum(["typed", "voice", "upload"]).default("typed"),
  }),
  z.object({
    action: z.literal("note.update"),
    id: z.string().uuid(),
    courseId: z.string().uuid().nullable(),
    title: z.string().trim().min(2).max(120),
    content: z.string().trim().min(1).max(30000),
    tags: z.array(z.string().trim().min(1).max(24)).max(8),
  }),
  z.object({
    action: z.literal("note.favorite"),
    id: z.string().uuid(),
    value: z.boolean(),
  }),
  z.object({ action: z.literal("note.trash"), id: z.string().uuid() }),
  z.object({ action: z.literal("note.restore"), id: z.string().uuid() }),
  z.object({ action: z.literal("note.delete"), id: z.string().uuid() }),
  z.object({
    action: z.literal("share.create"),
    noteId: z.string().uuid(),
    email: z.string().email(),
    permission: z.enum(["view", "edit"]),
  }),
  z.object({
    action: z.literal("message.create"),
    email: z.string().email(),
    body: z.string().trim().min(1).max(2000),
  }),
  z.object({ action: z.literal("notification.read"), id: z.string().uuid() }),
  z.object({
    action: z.literal("profile.update"),
    name: z.string().trim().min(2).max(60),
  }),
]);

type CourseRow = {
  id: string;
  name: string;
  code: string;
  color: string;
  description: string;
  created_at: string;
};
type NoteRow = {
  id: string;
  user_id: string;
  course_id: string | null;
  course_name: string | null;
  title: string;
  content: string;
  tags: string;
  source: Note["source"];
  is_favorite: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  share_permission: "view" | "edit" | null;
};
type AttachmentRow = {
  id: string;
  note_id: string;
  filename: string;
  mime_type: string;
  size: number;
};

function loadWorkspace(user: {
  id: string;
  name: string;
  email: string;
}): Workspace {
  const courses = (
    db
      .prepare(
        "SELECT id, name, code, color, description, created_at FROM courses WHERE user_id = ? ORDER BY created_at",
      )
      .all(user.id) as CourseRow[]
  ).map(
    (row): Course => ({
      id: row.id,
      name: row.name,
      code: row.code,
      color: row.color,
      description: row.description,
      createdAt: row.created_at,
    }),
  );

  const noteRows = db
    .prepare(
      `SELECT notes.id, notes.user_id, notes.course_id, courses.name AS course_name, notes.title, notes.content,
    notes.tags, notes.source, notes.is_favorite, notes.created_at, notes.updated_at, notes.deleted_at,
    (SELECT permission FROM shares WHERE shares.note_id = notes.id AND lower(shares.recipient_email) = lower(?)) AS share_permission
    FROM notes LEFT JOIN courses ON courses.id = notes.course_id
    WHERE notes.user_id = ? OR notes.id IN (SELECT note_id FROM shares WHERE lower(recipient_email) = lower(?))
    ORDER BY notes.updated_at DESC`,
    )
    .all(user.email, user.id, user.email) as NoteRow[];
  const attachmentRows = noteRows.length
    ? (db
        .prepare(
          `SELECT id, note_id, filename, mime_type, size FROM attachments WHERE note_id IN (${noteRows.map(() => "?").join(",")})`,
        )
        .all(...noteRows.map((note) => note.id)) as AttachmentRow[])
    : [];
  const notes = noteRows.map(
    (row): Note => ({
      id: row.id,
      courseId: row.course_id,
      courseName: row.course_name,
      title: row.title,
      content: row.content,
      tags: JSON.parse(row.tags),
      source: row.source,
      isFavorite: Boolean(row.is_favorite),
      isOwner: row.user_id === user.id,
      canEdit: row.user_id === user.id || row.share_permission === "edit",
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      deletedAt: row.deleted_at,
      attachments: attachmentRows
        .filter((item) => item.note_id === row.id)
        .map(
          (item): Attachment => ({
            id: item.id,
            noteId: item.note_id,
            filename: item.filename,
            mimeType: item.mime_type,
            size: item.size,
          }),
        ),
    }),
  );

  const messages = (
    db
      .prepare(
        `SELECT messages.id, sender.name AS sender_name, sender.email AS sender_email,
    messages.recipient_email, messages.body, messages.created_at, messages.sender_id
    FROM messages JOIN users sender ON sender.id = messages.sender_id
    WHERE messages.sender_id = ? OR lower(messages.recipient_email) = lower(?) ORDER BY messages.created_at`,
      )
      .all(user.id, user.email) as Array<{
      id: string;
      sender_name: string;
      sender_email: string;
      recipient_email: string;
      body: string;
      created_at: string;
      sender_id: string;
    }>
  ).map(
    (row): Message => ({
      id: row.id,
      senderName: row.sender_name,
      senderEmail: row.sender_email,
      recipientEmail: row.recipient_email,
      body: row.body,
      createdAt: row.created_at,
      mine: row.sender_id === user.id,
    }),
  );
  const notifications = (
    db
      .prepare(
        "SELECT id, title, body, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30",
      )
      .all(user.id) as Array<{
      id: string;
      title: string;
      body: string;
      is_read: number;
      created_at: string;
    }>
  ).map(
    (row): Notification => ({
      id: row.id,
      title: row.title,
      body: row.body,
      read: Boolean(row.is_read),
      createdAt: row.created_at,
    }),
  );
  const collaborators = db
    .prepare("SELECT name, email FROM users WHERE id != ? ORDER BY name")
    .all(user.id) as { name: string; email: string }[];
  return { user, courses, notes, messages, notifications, collaborators };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(loadWorkspace(user));
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Please check the submitted information." },
      { status: 400 },
    );
  const input = parsed.data;
  const now = new Date().toISOString();

  switch (input.action) {
    case "course.create":
      db.prepare(
        "INSERT INTO courses (id, user_id, name, code, color, description, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      ).run(
        randomUUID(),
        user.id,
        input.name,
        input.code.toUpperCase(),
        input.color,
        input.description,
        now,
      );
      break;
    case "course.delete":
      db.prepare("DELETE FROM courses WHERE id = ? AND user_id = ?").run(
        input.id,
        user.id,
      );
      break;
    case "note.create":
      db.prepare(
        `INSERT INTO notes (id, user_id, course_id, title, content, tags, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        randomUUID(),
        user.id,
        input.courseId,
        input.title,
        input.content,
        JSON.stringify(input.tags),
        input.source,
        now,
        now,
      );
      break;
    case "note.update": {
      const updateResult = db
        .prepare(
          `UPDATE notes SET course_id = ?, title = ?, content = ?, tags = ?, updated_at = ?
         WHERE id = ? AND (user_id = ? OR id IN
           (SELECT note_id FROM shares WHERE lower(recipient_email) = lower(?) AND permission = 'edit'))`,
        )
        .run(
          input.courseId,
          input.title,
          input.content,
          JSON.stringify(input.tags),
          now,
          input.id,
          user.id,
          user.email,
        );
      if (updateResult.changes === 0)
        return NextResponse.json(
          { error: "You only have view access to this note." },
          { status: 403 },
        );
      break;
    }
    case "note.favorite":
      db.prepare(
        "UPDATE notes SET is_favorite = ?, updated_at = ? WHERE id = ? AND user_id = ?",
      ).run(input.value ? 1 : 0, now, input.id, user.id);
      break;
    case "note.trash":
      db.prepare(
        "UPDATE notes SET deleted_at = ?, updated_at = ? WHERE id = ? AND user_id = ?",
      ).run(now, now, input.id, user.id);
      break;
    case "note.restore":
      db.prepare(
        "UPDATE notes SET deleted_at = NULL, updated_at = ? WHERE id = ? AND user_id = ?",
      ).run(now, input.id, user.id);
      break;
    case "note.delete":
      db.prepare(
        "DELETE FROM notes WHERE id = ? AND user_id = ? AND deleted_at IS NOT NULL",
      ).run(input.id, user.id);
      break;
    case "share.create": {
      const note = db
        .prepare("SELECT title FROM notes WHERE id = ? AND user_id = ?")
        .get(input.noteId, user.id) as { title: string } | undefined;
      if (!note)
        return NextResponse.json({ error: "Note not found." }, { status: 404 });
      db.prepare(
        `INSERT INTO shares (id, note_id, owner_id, recipient_email, permission, created_at) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(note_id, recipient_email) DO UPDATE SET permission = excluded.permission`,
      ).run(
        randomUUID(),
        input.noteId,
        user.id,
        input.email.toLowerCase(),
        input.permission,
        now,
      );
      const recipient = db
        .prepare("SELECT id FROM users WHERE lower(email) = lower(?)")
        .get(input.email) as { id: string } | undefined;
      if (recipient)
        db.prepare(
          "INSERT INTO notifications (id, user_id, title, body, created_at) VALUES (?, ?, ?, ?, ?)",
        ).run(
          randomUUID(),
          recipient.id,
          "Note shared with you",
          `${user.name} shared “${note.title}” with ${input.permission} access.`,
          now,
        );
      break;
    }
    case "message.create": {
      db.prepare(
        "INSERT INTO messages (id, sender_id, recipient_email, body, created_at) VALUES (?, ?, ?, ?, ?)",
      ).run(randomUUID(), user.id, input.email.toLowerCase(), input.body, now);
      const recipient = db
        .prepare("SELECT id FROM users WHERE lower(email) = lower(?)")
        .get(input.email) as { id: string } | undefined;
      if (recipient)
        db.prepare(
          "INSERT INTO notifications (id, user_id, title, body, created_at) VALUES (?, ?, ?, ?, ?)",
        ).run(
          randomUUID(),
          recipient.id,
          "New message",
          `${user.name}: ${input.body.slice(0, 100)}`,
          now,
        );
      break;
    }
    case "notification.read":
      db.prepare(
        "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
      ).run(input.id, user.id);
      break;
    case "profile.update":
      db.prepare("UPDATE users SET name = ? WHERE id = ?").run(
        input.name,
        user.id,
      );
      user.name = input.name;
      break;
  }
  return NextResponse.json(loadWorkspace(user));
}
