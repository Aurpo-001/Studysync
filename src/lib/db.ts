import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { randomUUID, scryptSync } from "node:crypto";

const dataDirectory =
  process.env.STUDYSYNC_DATA_DIR || path.join(process.cwd(), ".data");
mkdirSync(dataDirectory, { recursive: true });

const db = new Database(path.join(dataDirectory, "studysync.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS courses (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL, code TEXT NOT NULL, color TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id TEXT REFERENCES courses(id) ON DELETE SET NULL, title TEXT NOT NULL,
    content TEXT NOT NULL, tags TEXT NOT NULL DEFAULT '[]', source TEXT NOT NULL DEFAULT 'typed',
    is_favorite INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL, deleted_at TEXT
  );
  CREATE TABLE IF NOT EXISTS attachments (
    id TEXT PRIMARY KEY, note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
    filename TEXT NOT NULL, mime_type TEXT NOT NULL, size INTEGER NOT NULL, data BLOB NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS shares (
    id TEXT PRIMARY KEY, note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_email TEXT NOT NULL, permission TEXT NOT NULL DEFAULT 'view', created_at TEXT NOT NULL,
    UNIQUE(note_id, recipient_email)
  );
  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY, sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_email TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL, body TEXT NOT NULL, is_read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS notes_user_idx ON notes(user_id, updated_at DESC);
  CREATE INDEX IF NOT EXISTS messages_recipient_idx ON messages(recipient_email, created_at DESC);
`);

export function hashPassword(password: string) {
  const salt = randomUUID().replaceAll("-", "");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function seed() {
  const now = new Date().toISOString();
  const insertUser = db.prepare(
    "INSERT OR IGNORE INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
  );
  insertUser.run(
    "00000000-0000-4000-8000-000000000001",
    "Alex Morgan",
    "demo@studysync.app",
    hashPassword("demo1234"),
    now,
  );
  insertUser.run(
    "00000000-0000-4000-8000-000000000002",
    "Maya Chen",
    "maya@studysync.app",
    hashPassword("demo1234"),
    now,
  );
  const demoId = (
    db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get("demo@studysync.app") as { id: string }
  ).id;
  const teammateId = (
    db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get("maya@studysync.app") as { id: string }
  ).id;

  const existingCourses = db
    .prepare("SELECT COUNT(*) AS count FROM courses WHERE user_id = ?")
    .get(demoId) as { count: number };
  if (existingCourses.count > 0) return;

  const courses = [
    [
      "10000000-0000-4000-8000-000000000001",
      demoId,
      "Data Structures",
      "CSE220",
      "#5b7cfa",
      "Algorithms, trees, graphs and weekly problem sets",
    ],
    [
      "10000000-0000-4000-8000-000000000002",
      demoId,
      "Database Systems",
      "CSE370",
      "#18a974",
      "Relational modelling, SQL and database design",
    ],
    [
      "10000000-0000-4000-8000-000000000003",
      demoId,
      "Software Engineering",
      "CSE470",
      "#e28b3d",
      "Requirements, design patterns and team delivery",
    ],
  ] as const;
  const insertCourse = db.prepare(
    "INSERT OR IGNORE INTO courses (id, user_id, name, code, color, description, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  courses.forEach((course) => insertCourse.run(...course, now));

  const insertNote = db.prepare(`INSERT OR IGNORE INTO notes
    (id, user_id, course_id, title, content, tags, source, is_favorite, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  insertNote.run(
    "20000000-0000-4000-8000-000000000001",
    demoId,
    courses[0][0],
    "Binary search trees — review",
    "A binary search tree keeps smaller values on the left and larger values on the right. Average search, insert and delete operations run in O(log n) when the tree remains balanced.\n\nRevision prompt: compare AVL rotations with an unbalanced BST.",
    JSON.stringify(["trees", "exam"]),
    "typed",
    1,
    now,
    now,
  );
  insertNote.run(
    "20000000-0000-4000-8000-000000000002",
    demoId,
    courses[1][0],
    "Normalization checklist",
    "1NF removes repeating groups. 2NF removes partial dependencies. 3NF removes transitive dependencies. Always identify candidate keys before decomposing a relation.",
    JSON.stringify(["normalization", "database"]),
    "typed",
    0,
    now,
    now,
  );
  insertNote.run(
    "20000000-0000-4000-8000-000000000003",
    demoId,
    courses[2][0],
    "Sprint planning voice note",
    "Define a small sprint goal, select high-priority stories, check team capacity, and agree on a clear definition of done.",
    JSON.stringify(["agile", "team"]),
    "voice",
    0,
    now,
    now,
  );

  db.prepare(
    "INSERT OR IGNORE INTO messages (id, sender_id, recipient_email, body, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(
    "30000000-0000-4000-8000-000000000001",
    teammateId,
    "demo@studysync.app",
    "I added the ER diagram notes. Can you review the normalization section?",
    now,
  );
  db.prepare(
    "INSERT OR IGNORE INTO notifications (id, user_id, title, body, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(
    "40000000-0000-4000-8000-000000000001",
    demoId,
    "Workspace ready",
    "Your StudySync demo workspace has been prepared with sample courses and notes.",
    now,
  );
}

seed();

export default db;
