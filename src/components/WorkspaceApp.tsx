"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArchiveRestore,
  Bell,
  BookOpen,
  ChevronRight,
  File,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  MicOff,
  Moon,
  Paperclip,
  Plus,
  Search,
  Send,
  Share2,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import type { Course, Note, Workspace } from "@/lib/types";

type Section =
  | "overview"
  | "courses"
  | "notes"
  | "voice"
  | "collaboration"
  | "trash";
type RecognitionEventLike = {
  results: ArrayLike<{ 0: { transcript: string } }>;
};
type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: RecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
};

const colors = ["#5b7cfa", "#18a974", "#e28b3d", "#9a6bdc", "#d85f76"];
const navigation: {
  id: Section;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "courses", label: "Courses", icon: BookOpen },
  { id: "notes", label: "All notes", icon: FileText },
  { id: "voice", label: "Voice studio", icon: Mic },
  { id: "collaboration", label: "Collaboration", icon: Users },
  { id: "trash", label: "Trash", icon: Trash2 },
];

function relativeTime(value: string) {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function WorkspaceApp() {
  const router = useRouter();
  const [data, setData] = useState<Workspace | null>(null);
  const [section, setSection] = useState<Section>("overview");
  const [query, setQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState<string>("all");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [dark, setDark] = useState(false);
  const [noteEditor, setNoteEditor] = useState<Note | "new" | null>(null);
  const [courseDialog, setCourseDialog] = useState(false);
  const [shareNote, setShareNote] = useState<Note | null>(null);
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);

  async function refresh() {
    const response = await fetch("/api/workspace", { cache: "no-store" });
    if (response.status === 401) {
      router.push("/sign-in");
      return;
    }
    setData(await response.json());
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/workspace", { cache: "no-store" }).then(async (response) => {
      if (response.status === 401) {
        router.push("/sign-in");
        return;
      }
      if (active) {
        setData(await response.json());
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [router]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("studysync-theme", dark ? "dark" : "light");
  }, [dark]);

  async function action(payload: Record<string, unknown>, success?: string) {
    const response = await fetch("/api/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok) {
      setToast(result.error || "Could not complete that action.");
      return false;
    }
    setData(result);
    if (success) setToast(success);
    return true;
  }

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const liveNotes = useMemo(
    () => data?.notes.filter((note) => !note.deletedAt) || [],
    [data],
  );
  const trashNotes = useMemo(
    () => data?.notes.filter((note) => note.deletedAt) || [],
    [data],
  );
  const filteredNotes = useMemo(
    () =>
      liveNotes.filter((note) => {
        const matchesCourse =
          courseFilter === "all" ||
          note.courseId === courseFilter ||
          (courseFilter === "favorites" && note.isFavorite);
        const haystack =
          `${note.title} ${note.content} ${note.tags.join(" ")}`.toLowerCase();
        return matchesCourse && haystack.includes(query.toLowerCase());
      }),
    [liveNotes, query, courseFilter],
  );

  if (loading || !data)
    return (
      <div className="app-loading">
        <span className="brand-mark">S</span>
        <p>Preparing your workspace…</p>
      </div>
    );

  const unread = data.notifications.filter((item) => !item.read).length;

  return (
    <main className="workspace-shell">
      <aside className={`app-sidebar ${mobileMenu ? "open" : ""}`}>
        <div className="sidebar-head">
          <button
            className="brand compact"
            onClick={() => setSection("overview")}
          >
            <span className="brand-mark">S</span>
            <span>StudySync</span>
          </button>
          <button
            aria-label="Close menu"
            className="icon-button sidebar-close"
            onClick={() => setMobileMenu(false)}
          >
            <X />
          </button>
        </div>
        <nav className="sidebar-nav">
          <span className="nav-caption">Workspace</span>
          {navigation.slice(0, 5).map((item) => (
            <button
              key={item.id}
              className={section === item.id ? "active" : ""}
              onClick={() => {
                setSection(item.id);
                setMobileMenu(false);
              }}
            >
              <item.icon />
              <span>{item.label}</span>
              {item.id === "collaboration" && unread > 0 && <em>{unread}</em>}
            </button>
          ))}
          <span className="nav-caption library-caption">Library</span>
          <button
            className={
              courseFilter === "favorites" && section === "notes"
                ? "active"
                : ""
            }
            onClick={() => {
              setSection("notes");
              setCourseFilter("favorites");
            }}
          >
            <Star />
            <span>Favourites</span>
          </button>
          <button
            className={section === "trash" ? "active" : ""}
            onClick={() => setSection("trash")}
          >
            <Trash2 />
            <span>Trash</span>
            {trashNotes.length > 0 && <em>{trashNotes.length}</em>}
          </button>
        </nav>
        <div className="sidebar-profile">
          <span className="avatar">{initials(data.user.name)}</span>
          <div>
            <b>{data.user.name}</b>
            <small>{data.user.email}</small>
          </div>
          <button className="icon-button" onClick={logout} title="Sign out">
            <LogOut />
          </button>
        </div>
      </aside>

      <section className="app-content">
        <header className="app-header">
          <button
            aria-label="Open menu"
            className="icon-button menu-button"
            onClick={() => setMobileMenu(true)}
          >
            <Menu />
          </button>
          <div className="global-search">
            <Search />
            <input
              aria-label="Search workspace"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search notes, courses, or tags…"
              onFocus={() => setSection("notes")}
            />
          </div>
          <div className="header-actions">
            <button
              aria-label="Toggle theme"
              className="icon-button"
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
              className="icon-button notification-button"
              onClick={() => setSection("collaboration")}
            >
              <Bell />
              {unread > 0 && <span>{unread}</span>}
            </button>
            <button aria-label="Profile" className="avatar">
              {initials(data.user.name)}
            </button>
          </div>
        </header>

        <div className="page-content">
          {section === "overview" && (
            <Overview
              data={data}
              notes={liveNotes}
              onSection={setSection}
              onNewNote={() => setNoteEditor("new")}
            />
          )}
          {section === "courses" && (
            <Courses
              courses={data.courses}
              notes={liveNotes}
              onCreate={() => setCourseDialog(true)}
              onOpen={(id) => {
                setCourseFilter(id);
                setSection("notes");
              }}
              onDelete={(id) =>
                void action(
                  { action: "course.delete", id },
                  "Course removed. Its notes remain in your library.",
                )
              }
            />
          )}
          {section === "notes" && (
            <Notes
              notes={filteredNotes}
              courses={data.courses}
              filter={courseFilter}
              setFilter={setCourseFilter}
              onNew={() => setNoteEditor("new")}
              onEdit={setNoteEditor}
              onFavorite={(note) =>
                void action({
                  action: "note.favorite",
                  id: note.id,
                  value: !note.isFavorite,
                })
              }
              onTrash={(note) =>
                void action(
                  { action: "note.trash", id: note.id },
                  "Note moved to trash.",
                )
              }
              onShare={setShareNote}
            />
          )}
          {section === "voice" && (
            <VoiceStudio
              courses={data.courses}
              onSave={async (payload) => {
                const ok = await action(
                  { action: "note.create", ...payload, source: "voice" },
                  "Voice note saved.",
                );
                if (ok) setSection("notes");
              }}
            />
          )}
          {section === "collaboration" && (
            <Collaboration data={data} action={action} />
          )}
          {section === "trash" && (
            <Trash
              notes={trashNotes}
              restore={(id) =>
                void action({ action: "note.restore", id }, "Note restored.")
              }
              remove={(id) =>
                void action(
                  { action: "note.delete", id },
                  "Note deleted permanently.",
                )
              }
            />
          )}
        </div>
      </section>

      {noteEditor && (
        <NoteEditor
          note={noteEditor}
          courses={data.courses}
          onClose={() => setNoteEditor(null)}
          onSave={async (payload, file) => {
            let noteId = noteEditor === "new" ? null : noteEditor.id;
            const ok = await action(
              noteEditor === "new"
                ? { action: "note.create", ...payload, source: "typed" }
                : { action: "note.update", id: noteEditor.id, ...payload },
              "Note saved.",
            );
            if (!ok) return;
            if (!noteId && file) {
              const latest = (
                (await (await fetch("/api/workspace")).json()) as Workspace
              ).notes[0];
              noteId = latest.id;
            }
            if (file && noteId) {
              const form = new FormData();
              form.append("noteId", noteId);
              form.append("file", file);
              const upload = await fetch("/api/attachments", {
                method: "POST",
                body: form,
              });
              if (!upload.ok) setToast((await upload.json()).error);
              else await refresh();
            }
            setNoteEditor(null);
          }}
        />
      )}
      {courseDialog && (
        <CourseDialog
          onClose={() => setCourseDialog(false)}
          onSave={async (payload) => {
            if (
              await action(
                { action: "course.create", ...payload },
                "Course created.",
              )
            )
              setCourseDialog(false);
          }}
        />
      )}
      {shareNote && (
        <ShareDialog
          note={shareNote}
          people={data.collaborators}
          onClose={() => setShareNote(null)}
          onSave={async (email, permission) => {
            if (
              await action(
                {
                  action: "share.create",
                  noteId: shareNote.id,
                  email,
                  permission,
                },
                "Sharing access updated.",
              )
            )
              setShareNote(null);
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}

function PageTitle({
  eyebrow,
  title,
  copy,
  action,
}: {
  eyebrow: string;
  title: string;
  copy: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <span>{eyebrow}</span>
        <h1>{title}</h1>
        <p>{copy}</p>
      </div>
      {action}
    </div>
  );
}

function Overview({
  data,
  notes,
  onSection,
  onNewNote,
}: {
  data: Workspace;
  notes: Note[];
  onSection: (section: Section) => void;
  onNewNote: () => void;
}) {
  const date = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());
  return (
    <>
      <PageTitle
        eyebrow={date}
        title={`Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, ${data.user.name.split(" ")[0]}.`}
        copy="Here is what is happening across your study workspace."
        action={
          <button className="button primary" onClick={onNewNote}>
            <Plus />
            New note
          </button>
        }
      />
      <div className="metric-grid">
        <Metric
          label="Active courses"
          value={data.courses.length}
          note="Organized workspaces"
          icon={<BookOpen />}
        />
        <Metric
          label="Study notes"
          value={notes.length}
          note={`${notes.filter((note) => note.isFavorite).length} marked important`}
          icon={<FileText />}
        />
        <Metric
          label="Collaborators"
          value={data.collaborators.length}
          note="Available teammates"
          icon={<Users />}
        />
        <Metric
          label="Voice notes"
          value={notes.filter((note) => note.source === "voice").length}
          note="Captured from speech"
          icon={<Mic />}
        />
      </div>
      <div className="overview-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <span>RECENT WORK</span>
              <h2>Continue studying</h2>
            </div>
            <button className="text-button" onClick={() => onSection("notes")}>
              View all <ChevronRight />
            </button>
          </div>
          <div className="recent-list">
            {notes.slice(0, 4).map((note) => (
              <article key={note.id}>
                <span className="note-type">
                  <FileText />
                </span>
                <div>
                  <b>{note.title}</b>
                  <p>
                    {note.courseName || "Unfiled"} ·{" "}
                    {relativeTime(note.updatedAt)}
                  </p>
                </div>
                {note.isFavorite && <Star className="starred" />}
              </article>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <span>COURSE PULSE</span>
              <h2>Your workspaces</h2>
            </div>
          </div>
          <div className="course-pulse">
            {data.courses.slice(0, 4).map((course) => {
              const count = notes.filter(
                (note) => note.courseId === course.id,
              ).length;
              return (
                <button key={course.id} onClick={() => onSection("courses")}>
                  <i style={{ background: course.color }} />
                  <div>
                    <b>{course.code}</b>
                    <span>{course.name}</span>
                  </div>
                  <strong>{count}</strong>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}

function Metric({
  label,
  value,
  note,
  icon,
}: {
  label: string;
  value: number;
  note: string;
  icon: React.ReactNode;
}) {
  return (
    <article className="metric">
      <div>{icon}</div>
      <span>{label}</span>
      <b>{String(value).padStart(2, "0")}</b>
      <p>{note}</p>
    </article>
  );
}

function Courses({
  courses,
  notes,
  onCreate,
  onOpen,
  onDelete,
}: {
  courses: Course[];
  notes: Note[];
  onCreate: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <>
      <PageTitle
        eyebrow="Library"
        title="Course workspaces"
        copy="Keep lectures, files, and revision notes grouped by subject."
        action={
          <button className="button primary" onClick={onCreate}>
            <Plus />
            New course
          </button>
        }
      />
      <div className="course-grid">
        {courses.map((course) => (
          <article className="course-card" key={course.id}>
            <div
              className="course-accent"
              style={{ background: course.color }}
            />
            <div className="course-card-head">
              <span>{course.code}</span>
              <button
                aria-label={`Delete ${course.name}`}
                className="icon-button"
                onClick={() => onDelete(course.id)}
              >
                <Trash2 />
              </button>
            </div>
            <h2>{course.name}</h2>
            <p>
              {course.description ||
                "A focused space for your course materials."}
            </p>
            <div className="course-card-meta">
              <span>
                <FileText />
                {
                  notes.filter((note) => note.courseId === course.id).length
                }{" "}
                notes
              </span>
              <button onClick={() => onOpen(course.id)}>
                Open workspace <ChevronRight />
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function Notes({
  notes,
  courses,
  filter,
  setFilter,
  onNew,
  onEdit,
  onFavorite,
  onTrash,
  onShare,
}: {
  notes: Note[];
  courses: Course[];
  filter: string;
  setFilter: (value: string) => void;
  onNew: () => void;
  onEdit: (note: Note) => void;
  onFavorite: (note: Note) => void;
  onTrash: (note: Note) => void;
  onShare: (note: Note) => void;
}) {
  return (
    <>
      <PageTitle
        eyebrow="Knowledge base"
        title="All notes"
        copy="Search, edit, tag, share, and attach resources to your notes."
        action={
          <button className="button primary" onClick={onNew}>
            <Plus />
            New note
          </button>
        }
      />
      <div className="filter-row">
        <button
          className={filter === "all" ? "active" : ""}
          onClick={() => setFilter("all")}
        >
          All
        </button>
        <button
          className={filter === "favorites" ? "active" : ""}
          onClick={() => setFilter("favorites")}
        >
          <Star />
          Favourites
        </button>
        {courses.map((course) => (
          <button
            className={filter === course.id ? "active" : ""}
            onClick={() => setFilter(course.id)}
            key={course.id}
          >
            {course.code}
          </button>
        ))}
      </div>
      {notes.length === 0 ? (
        <Empty
          icon={<Search />}
          title="No matching notes"
          copy="Try another search or create a new note."
        />
      ) : (
        <div className="note-grid">
          {notes.map((note) => (
            <article
              className="note-card"
              key={note.id}
              onClick={() => onEdit(note)}
            >
              <div className="note-card-head">
                <span className={`source-badge ${note.source}`}>
                  {note.source === "voice" ? (
                    <Mic />
                  ) : note.source === "upload" ? (
                    <Upload />
                  ) : (
                    <FileText />
                  )}
                  {note.source}
                </span>
                <button
                  aria-label={
                    note.isFavorite
                      ? "Remove from favourites"
                      : "Add to favourites"
                  }
                  className="icon-button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onFavorite(note);
                  }}
                >
                  <Star className={note.isFavorite ? "starred" : ""} />
                </button>
              </div>
              <h2>{note.title}</h2>
              <p>{note.content}</p>
              <div className="tag-row">
                {note.tags.map((tag) => (
                  <span key={tag}>#{tag}</span>
                ))}
              </div>
              {note.attachments.length > 0 && (
                <div className="attachment-line">
                  <Paperclip />
                  {note.attachments.map((item) => (
                    <a
                      key={item.id}
                      href={`/api/attachments/${item.id}`}
                      onClick={(event) => event.stopPropagation()}
                      target="_blank"
                    >
                      {item.filename}
                    </a>
                  ))}
                </div>
              )}
              <footer>
                <span>
                  {note.courseName || "Unfiled"} ·{" "}
                  {relativeTime(note.updatedAt)}
                </span>
                {note.isOwner && (
                  <div>
                    <button
                      aria-label={`Share ${note.title}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onShare(note);
                      }}
                    >
                      <Share2 />
                    </button>
                    <button
                      aria-label={`Move ${note.title} to trash`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onTrash(note);
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                )}
              </footer>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function VoiceStudio({
  courses,
  onSave,
}: {
  courses: Course[];
  onSave: (payload: {
    title: string;
    content: string;
    tags: string[];
    courseId: string | null;
  }) => void;
}) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const [text, setText] = useState("");
  const [title, setTitle] = useState("Lecture voice note");
  const [courseId, setCourseId] = useState<string>("");
  const recognition = useRef<SpeechRecognitionLike | null>(null);

  function toggle() {
    if (listening) {
      recognition.current?.stop();
      setListening(false);
      return;
    }
    const speechWindow = window as typeof window & {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Constructor =
      speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Constructor) {
      setSupported(false);
      return;
    }
    const instance = new Constructor();
    instance.continuous = true;
    instance.interimResults = false;
    instance.lang = "en-US";
    instance.onresult = (event) => {
      let words = "";
      for (let index = 0; index < event.results.length; index += 1)
        words += `${event.results[index][0].transcript} `;
      setText((current) => `${current}${words}`);
    };
    instance.onend = () => setListening(false);
    instance.onerror = () => setListening(false);
    recognition.current = instance;
    instance.start();
    setListening(true);
  }
  return (
    <>
      <PageTitle
        eyebrow="Capture"
        title="Voice studio"
        copy="Speak naturally and turn your ideas into a searchable, editable note."
      />
      <div className="voice-layout">
        <section className="voice-recorder">
          <div className={`mic-orbit ${listening ? "listening" : ""}`}>
            <button
              aria-label={listening ? "Stop listening" : "Start voice capture"}
              onClick={toggle}
            >
              {listening ? <MicOff /> : <Mic />}
            </button>
          </div>
          <h2>{listening ? "Listening…" : "Ready when you are"}</h2>
          <p>
            {supported
              ? "Your browser processes speech recognition. Review the text before saving."
              : "Speech recognition is unavailable in this browser. You can still type or paste the transcript below."}
          </p>
          <span className="privacy-note">
            No audio is stored — only the transcript you choose to save.
          </span>
        </section>
        <section className="voice-draft">
          <label>
            Note title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label>
            Course
            <select
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
            >
              <option value="">Unfiled</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.code} — {course.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Live transcript
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Your spoken words will appear here…"
            />
          </label>
          <button
            className="button primary"
            disabled={!title.trim() || !text.trim()}
            onClick={() =>
              onSave({
                title,
                content: text,
                tags: ["voice-note"],
                courseId: courseId || null,
              })
            }
          >
            <Sparkles />
            Save as study note
          </button>
        </section>
      </div>
    </>
  );
}

function Collaboration({
  data,
  action,
}: {
  data: Workspace;
  action: (
    payload: Record<string, unknown>,
    success?: string,
  ) => Promise<boolean>;
}) {
  const [email, setEmail] = useState(data.collaborators[0]?.email || "");
  const [message, setMessage] = useState("");
  const thread = data.messages.filter(
    (item) => item.senderEmail === email || item.recipientEmail === email,
  );
  return (
    <>
      <PageTitle
        eyebrow="Team space"
        title="Collaboration"
        copy="Share context, exchange messages, and keep track of activity."
      />
      <div className="collaboration-grid">
        <section className="panel people-panel">
          <div className="panel-head">
            <div>
              <span>STUDY GROUP</span>
              <h2>People</h2>
            </div>
          </div>
          {data.collaborators.map((person) => (
            <button
              className={email === person.email ? "active" : ""}
              key={person.email}
              onClick={() => setEmail(person.email)}
            >
              <span className="avatar">{initials(person.name)}</span>
              <div>
                <b>{person.name}</b>
                <small>{person.email}</small>
              </div>
              <ChevronRight />
            </button>
          ))}
        </section>
        <section className="panel chat-panel">
          <div className="chat-head">
            <span className="avatar">
              {initials(
                data.collaborators.find((item) => item.email === email)?.name ||
                  "Study partner",
              )}
            </span>
            <div>
              <b>
                {data.collaborators.find((item) => item.email === email)
                  ?.name || "Study partner"}
              </b>
              <small>StudySync collaborator</small>
            </div>
          </div>
          <div className="messages">
            {thread.length === 0 && (
              <p className="quiet">
                Start a focused conversation about your shared notes.
              </p>
            )}
            {thread.map((item) => (
              <div
                className={`message ${item.mine ? "mine" : ""}`}
                key={item.id}
              >
                <span>{item.body}</span>
                <small>
                  {item.senderName} · {relativeTime(item.createdAt)}
                </small>
              </div>
            ))}
          </div>
          <form
            className="message-compose"
            onSubmit={async (event) => {
              event.preventDefault();
              if (!message.trim()) return;
              if (
                await action({ action: "message.create", email, body: message })
              )
                setMessage("");
            }}
          >
            <input
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Write a message…"
            />
            <button aria-label="Send message">
              <Send />
            </button>
          </form>
        </section>
        <section className="panel notification-panel">
          <div className="panel-head">
            <div>
              <span>ACTIVITY</span>
              <h2>Notifications</h2>
            </div>
          </div>
          {data.notifications.length === 0 && (
            <p className="quiet">You are all caught up.</p>
          )}
          {data.notifications.map((item) => (
            <button
              key={item.id}
              className={item.read ? "read" : ""}
              onClick={() =>
                void action({ action: "notification.read", id: item.id })
              }
            >
              <i />
              <div>
                <b>{item.title}</b>
                <p>{item.body}</p>
                <small>{relativeTime(item.createdAt)}</small>
              </div>
            </button>
          ))}
        </section>
      </div>
    </>
  );
}

function Trash({
  notes,
  restore,
  remove,
}: {
  notes: Note[];
  restore: (id: string) => void;
  remove: (id: string) => void;
}) {
  return (
    <>
      <PageTitle
        eyebrow="Recovery"
        title="Trash"
        copy="Restore deleted notes or remove them permanently."
      />
      {notes.length === 0 ? (
        <Empty
          icon={<Trash2 />}
          title="Trash is empty"
          copy="Deleted notes will appear here."
        />
      ) : (
        <div className="trash-list">
          {notes.map((note) => (
            <article key={note.id}>
              <span className="note-type">
                <File />
              </span>
              <div>
                <b>{note.title}</b>
                <p>Deleted {relativeTime(note.deletedAt || note.updatedAt)}</p>
              </div>
              <button className="button ghost" onClick={() => restore(note.id)}>
                <ArchiveRestore />
                Restore
              </button>
              <button className="button danger" onClick={() => remove(note.id)}>
                <Trash2 />
                Delete forever
              </button>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function Empty({
  icon,
  title,
  copy,
}: {
  icon: React.ReactNode;
  title: string;
  copy: string;
}) {
  return (
    <div className="empty-state">
      <span>{icon}</span>
      <h2>{title}</h2>
      <p>{copy}</p>
    </div>
  );
}

function NoteEditor({
  note,
  courses,
  onClose,
  onSave,
}: {
  note: Note | "new";
  courses: Course[];
  onClose: () => void;
  onSave: (
    payload: {
      title: string;
      content: string;
      tags: string[];
      courseId: string | null;
    },
    file: File | null,
  ) => void;
}) {
  const existing = note === "new" ? null : note;
  const [title, setTitle] = useState(existing?.title || "");
  const [content, setContent] = useState(existing?.content || "");
  const [tags, setTags] = useState(existing?.tags.join(", ") || "");
  const [courseId, setCourseId] = useState(existing?.courseId || "");
  const [file, setFile] = useState<File | null>(null);
  const editable = existing?.canEdit ?? true;
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal note-editor"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header>
          <div>
            <span>{existing ? "EDIT NOTE" : "NEW NOTE"}</span>
            <h2>
              {existing
                ? editable
                  ? "Refine your study note"
                  : "Review a shared note"
                : "Capture what matters"}
            </h2>
          </div>
          <button
            aria-label="Close note editor"
            className="icon-button"
            onClick={onClose}
          >
            <X />
          </button>
        </header>
        <div className="editor-fields">
          <label>
            Title
            <input
              autoFocus
              disabled={!editable}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="A clear, specific title"
            />
          </label>
          <div className="editor-row">
            <label>
              Course
              <select
                disabled={!editable}
                value={courseId}
                onChange={(event) => setCourseId(event.target.value)}
              >
                <option value="">Unfiled</option>
                {courses.map((course) => (
                  <option value={course.id} key={course.id}>
                    {course.code} — {course.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tags
              <input
                disabled={!editable}
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="exam, chapter-3"
              />
            </label>
          </div>
          <label>
            Note
            <textarea
              disabled={!editable}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Write the concept in your own words…"
            />
          </label>
          <label className="file-input">
            <Paperclip />
            <span>
              {file
                ? file.name
                : existing?.attachments[0]?.filename ||
                  "Attach a PDF, image, text, or PowerPoint file (max 5 MB)"}
            </span>
            <input
              disabled={!editable}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt,.pptx"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
            />
          </label>
        </div>
        <footer>
          <button className="button ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="button primary"
            disabled={!editable || !title.trim() || !content.trim()}
            onClick={() =>
              onSave(
                {
                  title,
                  content,
                  courseId: courseId || null,
                  tags: tags
                    .split(",")
                    .map((tag) => tag.trim().replace(/^#/, ""))
                    .filter(Boolean),
                },
                file,
              )
            }
          >
            Save note
          </button>
        </footer>
      </section>
    </div>
  );
}

function CourseDialog({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (payload: {
    name: string;
    code: string;
    description: string;
    color: string;
  }) => void;
}) {
  const [form, setForm] = useState({
    name: "",
    code: "",
    description: "",
    color: colors[0],
  });
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal small-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header>
          <div>
            <span>NEW WORKSPACE</span>
            <h2>Add a course</h2>
          </div>
          <button
            aria-label="Close course dialog"
            className="icon-button"
            onClick={onClose}
          >
            <X />
          </button>
        </header>
        <div className="editor-fields">
          <label>
            Course name
            <input
              autoFocus
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              placeholder="Computer Networks"
            />
          </label>
          <label>
            Course code
            <input
              value={form.code}
              onChange={(event) =>
                setForm({ ...form, code: event.target.value })
              }
              placeholder="CSE421"
            />
          </label>
          <label>
            Description
            <textarea
              className="short"
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              placeholder="What belongs in this workspace?"
            />
          </label>
          <label>
            Colour
            <div className="color-picker">
              {colors.map((color) => (
                <button
                  className={form.color === color ? "selected" : ""}
                  style={{ background: color }}
                  key={color}
                  onClick={() => setForm({ ...form, color })}
                />
              ))}
            </div>
          </label>
        </div>
        <footer>
          <button className="button ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="button primary"
            disabled={!form.name.trim() || !form.code.trim()}
            onClick={() => onSave(form)}
          >
            Create course
          </button>
        </footer>
      </section>
    </div>
  );
}

function ShareDialog({
  note,
  people,
  onClose,
  onSave,
}: {
  note: Note;
  people: { name: string; email: string }[];
  onClose: () => void;
  onSave: (email: string, permission: "view" | "edit") => void;
}) {
  const [email, setEmail] = useState(people[0]?.email || "");
  const [permission, setPermission] = useState<"view" | "edit">("view");
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal small-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header>
          <div>
            <span>SHARE NOTE</span>
            <h2>{note.title}</h2>
          </div>
          <button
            aria-label="Close sharing dialog"
            className="icon-button"
            onClick={onClose}
          >
            <X />
          </button>
        </header>
        <div className="editor-fields">
          <label>
            Collaborator email
            <input
              list="collaborators"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <datalist id="collaborators">
              {people.map((person) => (
                <option value={person.email} key={person.email}>
                  {person.name}
                </option>
              ))}
            </datalist>
          </label>
          <label>
            Permission
            <select
              value={permission}
              onChange={(event) =>
                setPermission(event.target.value as "view" | "edit")
              }
            >
              <option value="view">Can view</option>
              <option value="edit">Can edit</option>
            </select>
          </label>
          <p className="modal-hint">
            The collaborator receives an in-app notification when they have a
            StudySync account.
          </p>
        </div>
        <footer>
          <button className="button ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="button primary"
            disabled={!email.includes("@")}
            onClick={() => onSave(email, permission)}
          >
            <Share2 />
            Share note
          </button>
        </footer>
      </section>
    </div>
  );
}
