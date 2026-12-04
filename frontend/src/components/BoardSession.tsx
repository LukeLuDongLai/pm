"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { KanbanBoard } from "@/components/KanbanBoard";

type Session = "loading" | "signed-in" | "signed-out" | "unavailable";

const fieldClass = "w-full rounded-xl border border-[var(--stroke)] px-3 py-2";
const buttonClass = "rounded-xl bg-[var(--secondary-purple)] px-4 py-2 font-semibold text-white disabled:opacity-60";

export function BoardSession() {
  const [session, setSession] = useState<Session>("loading");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const handleSessionExpired = useCallback(() => {
    setError("Your session expired. Sign in again.");
    setSession("signed-out");
  }, []);

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((response) => {
        setSession(response.ok ? "signed-in" : response.status === 401 ? "signed-out" : "unavailable");
      })
      .catch(() => setSession("unavailable"));
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: form.get("username"), password: form.get("password") }),
      });
      if (response.status === 401) {
        setError("Invalid username or password.");
      } else if (response.ok) {
        setSession("signed-in");
      } else {
        setError("Sign-in is unavailable. Try again.");
      }
    } catch {
      setError("Sign-in is unavailable. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function signOut() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Sign-out failed");
      setSession("signed-out");
    } catch {
      setError("Could not sign out. Try again.");
    } finally {
      setPending(false);
    }
  }

  if (session === "loading" || session === "unavailable") {
    return (
      <main className="mx-auto max-w-md p-8">
        {session === "loading" ? (
          <p role="status">Checking your session…</p>
        ) : (
          <p role="alert">Could not check your session. Refresh the page to try again.</p>
        )}
      </main>
    );
  }

  if (session === "signed-in") {
    return (
      <>
        <div className="mx-auto flex max-w-[1500px] items-center justify-end gap-4 px-6 pt-6">
          {error && <p role="alert">{error}</p>}
          <button type="button" className={buttonClass} onClick={signOut} disabled={pending}>
            Sign out
          </button>
        </div>
        <KanbanBoard onSessionExpired={handleSessionExpired} />
      </>
    );
  }

  return (
    <main className="grid min-h-screen place-items-center px-6 py-12">
      <form onSubmit={signIn} className="w-full max-w-sm space-y-5 rounded-3xl border border-[var(--stroke)] bg-white p-8 shadow-[var(--shadow)]">
        <div className="h-1 w-12 rounded bg-[var(--accent-yellow)]" />
        <h1 className="font-display text-3xl font-semibold">Sign in to Kanban Studio</h1>
        <label className="block space-y-2">
          <span>Username</span>
          <input name="username" autoComplete="username" required className={fieldClass} />
        </label>
        <label className="block space-y-2">
          <span>Password</span>
          <input name="password" type="password" autoComplete="current-password" required className={fieldClass} />
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className={buttonClass} disabled={pending}>Sign in</button>
      </form>
    </main>
  );
}
