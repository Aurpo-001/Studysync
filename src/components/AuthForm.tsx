"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";

export default function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: mode === "sign-in" ? "demo@studysync.app" : "",
    password: mode === "sign-in" ? "demo1234" : "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isSignIn = mode === "sign-in";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const response = await fetch(
      `/api/auth/${isSignIn ? "login" : "register"}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      },
    );
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Something went wrong.");
      setLoading(false);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="auth-page">
      <Link className="auth-back" href="/">
        <ArrowLeft size={17} /> Back to StudySync
      </Link>
      <section className="auth-card">
        <Link className="brand auth-brand" href="/">
          <span className="brand-mark">S</span>
          <span>StudySync</span>
        </Link>
        <span className="eyebrow">
          {isSignIn ? "Welcome back" : "Your workspace awaits"}
        </span>
        <h1>
          {isSignIn
            ? "Continue your study flow."
            : "Build a better study system."}
        </h1>
        <p>
          {isSignIn
            ? "Sign in to access your courses, notes, and collaborators."
            : "Create an account to organize your academic work in one place."}
        </p>
        <form onSubmit={submit}>
          {!isSignIn && (
            <label>
              Full name
              <input
                required
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                autoComplete="name"
                placeholder="Your name"
              />
            </label>
          )}
          <label>
            Email address
            <input
              required
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm({ ...form, email: event.target.value })
              }
              autoComplete="email"
              placeholder="you@university.edu"
            />
          </label>
          <label>
            Password
            <input
              required
              minLength={8}
              type="password"
              value={form.password}
              onChange={(event) =>
                setForm({ ...form, password: event.target.value })
              }
              autoComplete={isSignIn ? "current-password" : "new-password"}
              placeholder="At least 8 characters"
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button primary auth-submit" disabled={loading}>
            {loading ? "Please wait…" : isSignIn ? "Sign in" : "Create account"}
            <ArrowRight size={17} />
          </button>
        </form>
        {isSignIn && (
          <aside className="demo-callout">
            <b>Demo account</b>
            <span>demo@studysync.app · demo1234</span>
          </aside>
        )}
        <p className="auth-switch">
          {isSignIn ? "New to StudySync?" : "Already have an account?"}{" "}
          <Link href={isSignIn ? "/sign-up" : "/sign-in"}>
            {isSignIn ? "Create an account" : "Sign in"}
          </Link>
        </p>
      </section>
    </main>
  );
}
