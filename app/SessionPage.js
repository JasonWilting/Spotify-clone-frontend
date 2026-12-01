"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import MusicPage from "./MusicPage";
import Playlists from "./Playlists";

const backend = process.env.NEXT_PUBLIC_BACKEND_URL || (typeof window === "undefined" ? "http://localhost:3000" : window.location.origin);

export default function SessionPage({ view }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    fetch(new URL("/api/auth/me", backend), {
      credentials: "include", cache: "no-store",
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
    }).then(async (response) => {
      if (response.status === 401) {
        router.replace("/inloggen");
        return;
      }
      if (!response.ok) throw new Error("Sessie controleren mislukt");
      const current = await response.json();
      if (!controller.signal.aborted) setUser(current);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Kan je account niet laden. Controleer de verbinding.");
    });
    return () => controller.abort();
  }, [router, attempt]);

  async function logout() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(new URL("/api/auth/logout", backend), {
        method: "POST", credentials: "include", signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error("Uitloggen mislukt");
      setUser(null);
      router.replace("/inloggen");
    } catch {
      setError("Uitloggen mislukt. Probeer opnieuw.");
    } finally {
      setBusy(false);
    }
  }

  if (!user) return (
    <main className="session-status">
      <p role="status">{error || "Account controleren…"}</p>
      {error && <button onClick={() => setAttempt((value) => value + 1)}>Opnieuw proberen</button>}
    </main>
  );

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Navigatie">
        <Link className="brand" href="/zoeken">Spotify Clone</Link>
        <Link className="nav-link" href="/zoeken" aria-current={view === "search" ? "page" : undefined}>Zoeken</Link>
        <Link className="nav-link" href="/gelikete-nummers" aria-current={view === "liked" ? "page" : undefined}>Gelikete nummers</Link>
        <Link className="nav-link" href="/playlists" aria-current={view === "playlists" ? "page" : undefined}>Playlists</Link>
        <p className="signed-in">{user.username}</p>
        <button type="button" disabled={busy} onClick={logout}>Uitloggen</button>
      </aside>
      <main>
        {error && <p className="results" role="status">{error}</p>}
        {view === "playlists" ? <Playlists key={user.id} /> : <MusicPage key={user.id} user={user} view={view} />}
      </main>
    </div>
  );
}
