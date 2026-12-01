"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PlaylistTracks from "./PlaylistTracks";

const backend = process.env.NEXT_PUBLIC_BACKEND_URL || (typeof window === "undefined" ? "http://localhost:3000" : window.location.origin);

export default function Playlists() {
  const router = useRouter();
  const [library, setLibrary] = useState({ status: "loading", items: [] });
  const [attempt, setAttempt] = useState(0);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [expanded, setExpanded] = useState(null);
  const submitting = useRef(false);
  const createRequest = useRef(null);

  useEffect(() => () => createRequest.current?.abort(), []);

  useEffect(() => {
    const request = new AbortController();
    setLibrary({ status: "loading", items: [] });
    fetch(new URL("/api/playlists", backend), {
      credentials: "include", cache: "no-store",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
    }).then(async (response) => {
      if (response.status === 401) { router.replace("/inloggen"); return; }
      if (!response.ok) throw new Error();
      const items = await response.json();
      if (!request.signal.aborted) setLibrary({ status: "ready", items });
    }).catch(() => {
      if (!request.signal.aborted) setLibrary({ status: "error", items: [] });
    });
    return () => request.abort();
  }, [attempt, router]);

  async function createPlaylist(event) {
    event.preventDefault();
    if (submitting.current || library.status !== "ready") return;
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 255) {
      setMessage("Vul een playlistnaam van 1 tot 255 tekens in.");
      return;
    }
    submitting.current = true;
    setBusy(true);
    setMessage("");
    const request = new AbortController();
    createRequest.current = request;
    try {
      const response = await fetch(new URL("/api/playlists", backend), {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(15000)]),
      });
      if (response.status === 401) { router.replace("/inloggen"); return; }
      if (response.status === 400) {
        setMessage("Vul een playlistnaam van 1 tot 255 tekens in.");
        return;
      }
      if (!response.ok) throw new Error();
      const playlist = await response.json();
      if (request.signal.aborted) return;
      setLibrary((previous) => ({ ...previous, items: [playlist, ...previous.items] }));
      setName("");
      setMessage(`Playlist ‘${playlist.name}’ is aangemaakt.`);
    } catch {
      if (!request.signal.aborted) {
        setMessage("Geen bevestiging ontvangen. Ververs het overzicht om te controleren of je playlist is aangemaakt.");
        setLibrary((previous) => ({ ...previous, status: "error" }));
      }
    } finally {
      submitting.current = false;
      if (!request.signal.aborted) setBusy(false);
    }
  }

  return <>
    <header className="intro">
      <p className="eyebrow">Jouw bibliotheek</p>
      <h1>Playlists</h1>
      <form className="account-form" onSubmit={createPlaylist}>
        <fieldset disabled={busy || library.status !== "ready"}>
          <label htmlFor="playlist-name">Naam van je nieuwe playlist
            <input id="playlist-name" value={name} onChange={(event) => setName(event.target.value)}
              maxLength={255} required placeholder="Bijvoorbeeld: Onderweg" />
          </label>
          <button disabled={!name.trim()}>{busy ? "Aanmaken…" : "Playlist maken"}</button>
        </fieldset>
      </form>
      <p role="status">{message}</p>
    </header>
    <section className="results" aria-labelledby="my-playlists" aria-busy={library.status === "loading"}>
      <h2 id="my-playlists">Mijn playlists</h2>
      {library.status === "loading" && <p role="status">Playlists laden…</p>}
      {library.status === "error" && <div>
        <p role="status">Het overzicht kon niet worden bijgewerkt.</p>
        <button type="button" onClick={() => setAttempt((value) => value + 1)}>Overzicht verversen</button>
      </div>}
      {library.status === "ready" && library.items.length === 0 && <p>Je hebt nog geen playlists. Maak hierboven je eerste playlist.</p>}
      <ul className="tracks">{library.items.map((playlist) => <li className="track" key={playlist.id}>
        <div className="track-info"><strong>{playlist.name}</strong></div>
        <button className="track-action" type="button" aria-expanded={expanded === playlist.id}
          onClick={() => setExpanded(expanded === playlist.id ? null : playlist.id)}>
          {expanded === playlist.id ? "Nummers verbergen" : "Nummers bekijken"}
        </button>
        {expanded === playlist.id && <PlaylistTracks playlist={playlist} />}
      </li>)}</ul>
    </section>
  </>;
}
