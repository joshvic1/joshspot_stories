"use client";

import { useState } from "react";
import { LockKeyhole, UnlockKeyhole } from "lucide-react";
import "../styles/editorialStories.css";

function destination() {
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/admin";
  const target = new URL(next, window.location.origin);
  if (target.origin !== window.location.origin) return "/admin";
  if (target.pathname === "/admin/login") return "/admin";
  return target.pathname === "/review" || target.pathname === "/admin" || target.pathname.startsWith("/admin/")
    ? target.pathname + target.search : "/admin";
}

export default function AdminLoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/admin-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error || "Could not sign in.");
      }
      window.location.replace(destination());
    } catch (err) {
      setError(err.message || "Could not sign in.");
      setBusy(false);
    }
  }

  return (
    <div className="editorial-gate min-h-dvh">
      <section className="editorial-gate-card" aria-labelledby="admin-sign-in-title">
        <span className="admin-brand-mark w-10"><LockKeyhole size={20} /></span>
        <h1 id="admin-sign-in-title">Joshspot admin</h1>
        <p>Use your shared password for Admin and Review.</p>
        <form onSubmit={signIn} className="editorial-edit">
          <label>Admin password
            <input type="password" autoComplete="current-password" autoFocus required maxLength={256}
              value={password} disabled={busy} onChange={(event) => { setPassword(event.target.value); setError(""); }} />
          </label>
          {error && <p className="editorial-error text-sm" role="alert">{error}</p>}
          <button className="editorial-button editorial-primary" disabled={busy}>
            <UnlockKeyhole size={16} /> {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </section>
    </div>
  );
}
