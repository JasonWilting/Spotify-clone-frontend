"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const backend = process.env.NEXT_PUBLIC_BACKEND_URL || (typeof window === "undefined" ? "http://localhost:3000" : window.location.origin);

export default function TrackActions({ spotifyId, trackName, playlistId, onRemoved }) {
  const router = useRouter();
  const root = useRef(null);
  const trigger = useRef(null);
  const pending = useRef(false);
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState({ status: "loading", playlists: [], memberships: [], liked: false });
  const [mode, setMode] = useState(null);
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!open) return;
    function outside(event) { if (!root.current?.contains(event.target)) setOpen(false); }
    function escape(event) {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  async function request(path, method = "GET") {
    const response = await fetch(new URL(path, backend), {
      method, credentials: "include", cache: "no-store", signal: AbortSignal.timeout(10000),
    });
    if (response.status === 401) router.replace("/inloggen");
    if (!response.ok) throw new Error();
    return response.status === 204 ? null : response.json();
  }

  async function load() {
    setOpen(true); setMode(null); setMessage("");
    setState((previous) => ({ ...previous, status: "loading" }));
    try {
      const [playlists, memberships, likes] = await Promise.all([
        request("/api/playlists"), request(`/api/playlists/tracks/${spotifyId}/memberships`), request("/api/liked-tracks"),
      ]);
      setState({ status: "ready", playlists, memberships, liked: likes.includes(spotifyId) });
    } catch { setState((previous) => ({ ...previous, status: "error" })); }
  }

  async function act(action, target) {
    if (pending.current) return;
    pending.current = true;
    setState((previous) => ({ ...previous, status: "saving" })); setMessage("");
    try {
      if (action === "like") {
        await request(`/api/liked-tracks/${spotifyId}`, state.liked ? "DELETE" : "PUT");
        setState((previous) => ({ ...previous, liked: !previous.liked }));
        setMessage(state.liked ? "Like verwijderd." : "Nummer geliket.");
        window.dispatchEvent(new Event("likes-changed"));
      } else {
        await request(`/api/playlists/${target}/tracks/${spotifyId}`, action === "add" ? "PUT" : "DELETE");
        setState((previous) => ({ ...previous, memberships: action === "add"
          ? [...new Set([...previous.memberships, Number(target)])]
          : previous.memberships.filter((id) => id !== Number(target)) }));
        setMessage(action === "add" ? "Nummer toegevoegd aan playlist." : "Nummer verwijderd uit playlist.");
        setMode(null);
        if (action === "remove" && Number(target) === playlistId) onRemoved?.(spotifyId);
      }
    } catch { setMessage("Wijzigen mislukt. Probeer opnieuw."); }
    finally { pending.current = false; setState((previous) => ({ ...previous, status: "ready" })); }
  }

  const removable = state.playlists.filter((playlist) => state.memberships.includes(playlist.id));
  const choices = mode === "remove" ? removable : state.playlists;
  function choose(action) {
    setMode(action); setMessage("");
    const items = action === "remove" ? removable : state.playlists;
    setSelected(String(items.find((p) => p.id === playlistId)?.id ?? items[0]?.id ?? ""));
  }

  return <div className="track-menu" ref={root}>
    <button className="track-action track-menu-trigger" type="button" ref={trigger}
      aria-label={`Opties voor ${trackName || "nummer"}`} aria-expanded={open} aria-controls={panelId}
      onClick={() => open ? setOpen(false) : load()}>⋯</button>
    {open && <div className="track-menu-panel" id={panelId} aria-label="Nummeropties">
      {state.status === "loading" && <p role="status">Opties laden…</p>}
      {state.status === "error" && <><p role="status">Opties laden mislukt.</p><button type="button" onClick={load}>Opnieuw proberen</button></>}
      {["ready", "saving"].includes(state.status) && <>
        <button type="button" disabled={state.status === "saving"} onClick={() => act("like")}>
          {state.liked ? "Like verwijderen" : "Liken"}
        </button>
        <button type="button" disabled={state.status === "saving"} onClick={() => choose("add")}>Toevoegen aan playlist</button>
        <button type="button" disabled={state.status === "saving" || !removable.length}
          onClick={() => choose("remove")}>Verwijderen uit playlist</button>
        {!removable.length && <small>Dit nummer staat nog niet in een playlist.</small>}
        {mode && (choices.length ? <form onSubmit={(event) => { event.preventDefault(); act(mode, selected); }}>
          <label>Kies playlist
            <select value={selected} disabled={state.status === "saving"} onChange={(event) => setSelected(event.target.value)}>
              {choices.map((playlist) => <option key={playlist.id} value={playlist.id}>{playlist.name}</option>)}
            </select>
          </label>
          <button disabled={state.status === "saving" || !selected}>{mode === "remove" ? "Verwijderen" : "Toevoegen"}</button>
        </form> : <p>Je hebt nog geen playlists. <Link href="/playlists">Maak een playlist</Link>.</p>)}
      </>}
      <p role="status">{message}</p>
    </div>}
  </div>;
}
