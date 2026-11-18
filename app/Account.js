"use client";

import { useEffect, useState } from "react";

const backend = process.env.NEXT_PUBLIC_BACKEND_URL || (typeof window === "undefined" ? "http://localhost:3000" : window.location.origin);

export default function Account({ onUserChange }) {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState("login");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(new URL("/api/auth/me", backend), { credentials: "include", signal: controller.signal })
      .then(async (response) => {
        if (response.ok) {
          const current = await response.json();
          setUser(current);
          onUserChange(current);
        }
        else if (response.status !== 401) setMessage("Account ophalen is mislukt.");
      })
      .catch(() => {
        if (!controller.signal.aborted) setMessage("Kan de backend niet bereiken.");
      })
      .finally(() => { if (!controller.signal.aborted) setReady(true); });
    return () => controller.abort();
  }, [onUserChange]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    try {
      const response = await fetch(new URL(`/api/auth/${mode}`, backend), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        const errors = {
          400: "Controleer je e-mailadres en gebruikersnaam. Gebruik een wachtwoord van 8 tot 256 tekens met een hoofdletter en cijfer.",
          401: "E-mailadres of wachtwoord is onjuist.",
          409: "Dit e-mailadres is al geregistreerd.",
        };
        setMessage(errors[response.status] || "Accountaanvraag mislukt. Probeer opnieuw.");
        return;
      }
      const current = await response.json();
      setUser(current);
      onUserChange(current);
      form.reset();
    } catch {
      setMessage("Kan de backend niet bereiken. Probeer opnieuw.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(new URL("/api/auth/logout", backend), {
        method: "POST", credentials: "include", signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error("Uitloggen mislukt");
      setUser(null);
      onUserChange(null);
    } catch {
      setMessage("Uitloggen mislukt. Probeer opnieuw.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="results account" aria-labelledby="account-title">
      <h2 id="account-title">Je account</h2>
      {!ready ? <p role="status">Account laden…</p> : user ? (
        <div>
          <p>Ingelogd als <strong>{user.username}</strong> ({user.email})</p>
          <button type="button" disabled={busy} onClick={logout}>Uitloggen</button>
        </div>
      ) : (
        <>
          <div className="account-tabs">
            <button type="button" aria-pressed={mode === "login"} disabled={busy}
              onClick={() => { setMode("login"); setMessage(""); }}>Inloggen</button>
            <button type="button" aria-pressed={mode === "register"} disabled={busy}
              onClick={() => { setMode("register"); setMessage(""); }}>Registreren</button>
          </div>
          <form key={mode} className="account-form" onSubmit={submit}>
            <fieldset disabled={busy}>
              {mode === "register" && <label>Gebruikersnaam
                <input name="username" autoComplete="username" maxLength={80} required />
              </label>}
              <label>E-mailadres
                <input name="email" type="email" autoComplete="email" maxLength={254} required />
              </label>
              <label>Wachtwoord
                <input name="password" type="password" autoComplete={mode === "register" ? "new-password" : "current-password"}
                  minLength={mode === "register" ? 8 : undefined} maxLength={256}
                  pattern={mode === "register" ? "(?=.*[A-Z])(?=.*[0-9]).{8,256}" : undefined}
                  aria-describedby={mode === "register" ? "password-help" : undefined} required />
              </label>
              {mode === "register" && <p id="password-help">Minimaal 8 tekens, met minstens één hoofdletter en één cijfer.</p>}
              <button>{busy ? "Even geduld…" : mode === "register" ? "Account aanmaken" : "Inloggen"}</button>
            </fieldset>
          </form>
        </>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
