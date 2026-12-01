"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LikedTrackRow } from "./MusicPage";

const backend = process.env.NEXT_PUBLIC_BACKEND_URL || (typeof window === "undefined" ? "http://localhost:3000" : window.location.origin);

export default function PlaylistTracks({ playlist }) {
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ status: "loading", ids: [] });
  useEffect(() => {
    const request = new AbortController();
    setState({ status: "loading", ids: [] });
    fetch(new URL(`/api/playlists/${playlist.id}/tracks`, backend), {
      credentials: "include", cache: "no-store",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
    }).then(async (response) => {
      if (response.status === 401) { router.replace("/inloggen"); return; }
      if (!response.ok) throw new Error();
      const ids = await response.json();
      if (!request.signal.aborted) setState({ status: "ready", ids });
    }).catch(() => {
      if (!request.signal.aborted) setState({ status: "error", ids: [] });
    });
    return () => request.abort();
  }, [playlist.id, attempt, router]);

  return <section className="playlist-content" aria-label={`Nummers in ${playlist.name}`}>
    {state.status === "loading" && <p role="status">Nummers laden…</p>}
    {state.status === "error" && <p role="status">Nummers ophalen mislukt.</p>}
    {state.status === "ready" && !state.ids.length && <p>Deze playlist is leeg. Voeg nummers toe via Zoeken.</p>}
    {state.status === "error" && <button className="track-action" onClick={() => setAttempt((value) => value + 1)}>Opnieuw proberen</button>}
    <ul className="tracks">{state.ids.map((id) => <LikedTrackRow key={id} spotifyId={id} playlistId={playlist.id} onRemoved={(removed) => setState((previous) => ({ ...previous, ids: previous.ids.filter((id) => id !== removed) }))} />)}</ul>
  </section>;
}

