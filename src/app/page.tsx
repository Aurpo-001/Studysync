import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Check,
  FileText,
  Mic2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";

export default async function HomePage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <main className="landing">
      <nav className="marketing-nav shell">
        <Link className="brand" href="/">
          <span className="brand-mark">S</span>
          <span>StudySync</span>
        </Link>
        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#workflow">How it works</a>
        </div>
        <div className="nav-actions">
          <Link className="button ghost" href="/sign-in">
            Sign in
          </Link>
          <Link className="button dark" href="/sign-up">
            Create account
          </Link>
        </div>
      </nav>

      <section className="hero shell">
        <div className="hero-copy">
          <span className="eyebrow">
            Built for the way students actually study
          </span>
          <h1>Your classes, notes and study group — finally in sync.</h1>
          <p>
            Turn scattered materials into an organized study system. Capture
            ideas, attach resources, and work with classmates without losing
            focus.
          </p>
          <div className="hero-actions">
            <Link className="button primary large" href="/sign-up">
              Start organizing <ArrowRight size={18} />
            </Link>
            <Link className="button ghost large" href="/sign-in">
              Try the demo
            </Link>
          </div>
          <div className="trust-line">
            <span>
              <Check size={16} /> No credit card
            </span>
            <span>
              <Check size={16} /> Local-first demo
            </span>
            <span>
              <Check size={16} /> Private by default
            </span>
          </div>
        </div>
        <div
          className="product-preview"
          aria-label="StudySync dashboard preview"
        >
          <div className="preview-sidebar">
            <span className="preview-logo">S</span>
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="preview-main">
            <div className="preview-top">
              <div>
                <small>MONDAY, 7 SEPTEMBER</small>
                <strong>Good morning, Alex</strong>
              </div>
              <span className="avatar">AM</span>
            </div>
            <div className="preview-stats">
              <div>
                <small>ACTIVE COURSES</small>
                <b>3</b>
              </div>
              <div>
                <small>STUDY NOTES</small>
                <b>12</b>
              </div>
              <div>
                <small>THIS WEEK</small>
                <b>6h 40m</b>
              </div>
            </div>
            <div className="preview-grid">
              <div className="preview-panel">
                <span className="panel-label">RECENT NOTES</span>
                <article>
                  <em className="dot blue" />
                  <div>
                    <b>Binary search trees</b>
                    <small>CSE220 · Updated today</small>
                  </div>
                </article>
                <article>
                  <em className="dot green" />
                  <div>
                    <b>Normalization checklist</b>
                    <small>CSE370 · Yesterday</small>
                  </div>
                </article>
              </div>
              <div className="preview-panel focus-card">
                <span className="panel-label">NEXT UP</span>
                <b>Software Engineering</b>
                <p>Sprint review at 2:30 PM</p>
                <button>Open workspace</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="features shell">
        <div className="section-heading">
          <span className="eyebrow">A calmer academic workspace</span>
          <h2>Everything useful. Nothing distracting.</h2>
          <p>
            StudySync brings the essential parts of your workflow into one
            clear, dependable place.
          </p>
        </div>
        <div className="feature-grid">
          <article>
            <BookOpen />
            <h3>Course workspaces</h3>
            <p>
              Group notes and resources by course, then find anything with fast
              search and filters.
            </p>
          </article>
          <article>
            <FileText />
            <h3>Structured notes</h3>
            <p>
              Write, edit, tag, favourite, attach files, and recover deleted
              notes from the trash.
            </p>
          </article>
          <article>
            <Mic2 />
            <h3>Voice capture</h3>
            <p>
              Turn quick spoken ideas into editable notes with browser-based
              speech recognition.
            </p>
          </article>
          <article>
            <Users />
            <h3>Study together</h3>
            <p>
              Share notes with view or edit access and keep team conversations
              beside the work.
            </p>
          </article>
        </div>
      </section>

      <section id="workflow" className="workflow shell">
        <div>
          <span className="eyebrow">Simple by design</span>
          <h2>From lecture to revision in three steps.</h2>
        </div>
        <ol>
          <li>
            <span>01</span>
            <div>
              <b>Capture</b>
              <p>Type a note, speak an idea, or attach a file.</p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <b>Organize</b>
              <p>Add it to a course and tag the important topics.</p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <b>Collaborate</b>
              <p>Share it with a classmate and discuss the next step.</p>
            </div>
          </li>
        </ol>
      </section>

      <footer className="shell">
        <Link className="brand" href="/">
          <span className="brand-mark">S</span>
          <span>StudySync</span>
        </Link>
        <p>Designed for focused, collaborative learning.</p>
        <span className="security">
          <ShieldCheck size={16} /> Secure session-based access
        </span>
      </footer>
    </main>
  );
}
