"use client";

import { useEffect, useState } from "react";

const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";
const libraryUrl = new URL("/api/liked-tracks", backendUrl);
const pageSize = 10;

function TrackRow({ track, spotifyId, fallback, children }) {
  const cover = track?.album?.images?.[0]?.url;
  return (
    <li className="track">
      {cover ? <img src={cover} width="48" height="48" alt="" /> : <span className="cover-placeholder" />}
      <div className="track-info">
        <strong>{track?.name ?? fallback}</strong>
        {track && <span>{track.artists?.map((artist) => artist.name).join(", ")}</span>}
      </div>
      <a href={`https://open.spotify.com/track/${spotifyId}`} target="_blank" rel="noreferrer">
        Open in Spotify
      </a>
      {children}
    </li>
  );
}

function LikeButton({ liked, trackName, pending, error, disabled, onClick }) {
  const action = liked ? "Unlike" : "Like";
  return (
    <>
      <button className="track-action" type="button" disabled={disabled || pending}
        aria-label={trackName ? `${action}: ${trackName}` : action} onClick={onClick}>
        {pending ? (liked ? "Verwijderen…" : "Opslaan…") : action}
      </button>
      {error && (
        <span className="track-error" role="status">
          {liked ? "Verwijderen mislukt. Probeer het opnieuw." : "Opslaan mislukt. Probeer het opnieuw."}
        </span>
      )}
    </>
  );
}

function LikedTrackRow({ spotifyId, knownTrack, pending, error, onUnlike }) {
  const [details, setDetails] = useState({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (knownTrack) return;
    const request = new AbortController();
    const url = new URL(`/api/tracks/${spotifyId}`, backendUrl);
    fetch(url, { signal: AbortSignal.any([request.signal, AbortSignal.timeout(25000)]) })
      .then((response) => {
        if (!response.ok) throw new Error("Nummerdetails ophalen mislukt");
        return response.json();
      })
      .then((track) => setDetails({ status: "ready", track }))
      .catch(() => {
        if (!request.signal.aborted) setDetails({ status: "error" });
      });
    return () => request.abort();
  }, [spotifyId, knownTrack, attempt]);

  const track = knownTrack ?? details.track;
  return (
    <TrackRow track={track} spotifyId={spotifyId}
      fallback={details.status === "error" ? "Nummerdetails niet beschikbaar" : "Nummerdetails laden…"}>
      {!knownTrack && details.status === "error" && (
        <button className="track-action" type="button" onClick={() => {
          setDetails({ status: "loading" });
          setAttempt((previous) => previous + 1);
        }}>Opnieuw proberen</button>
      )}
      <LikeButton liked trackName={track?.name} pending={pending} error={error} onClick={onUnlike} />
    </TrackRow>
  );
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState({ status: "idle" });
  const [library, setLibrary] = useState({ status: "loading" });
  const [libraryAttempt, setLibraryAttempt] = useState(0);
  const [pendingLikes, setPendingLikes] = useState({});
  const [likeErrors, setLikeErrors] = useState({});
  const [knownTracks, setKnownTracks] = useState({});
  const [visibleCount, setVisibleCount] = useState(pageSize);

  useEffect(() => {
    const request = new AbortController();
    async function loadLibrary() {
      try {
        let id = localStorage.getItem("spotify-clone-library-id");
        if (!id) {
          id = crypto.randomUUID();
          localStorage.setItem("spotify-clone-library-id", id);
        }
        const response = await fetch(libraryUrl, {
          headers: { "X-Library-Id": id },
          signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Bibliotheek ophalen mislukt");
        const ids = await response.json();
        if (!request.signal.aborted) setLibrary({ status: "ready", id, ids });
      } catch {
        if (!request.signal.aborted) setLibrary({ status: "error" });
      }
    }
    loadLibrary();
    return () => request.abort();
  }, [libraryAttempt]);

  async function updateLike(id, liked, track) {
    setPendingLikes((previous) => ({ ...previous, [id]: true }));
    setLikeErrors((previous) => ({ ...previous, [id]: false }));
    try {
      const response = await fetch(new URL(`/api/liked-tracks/${id}`, backendUrl), {
        method: liked ? "PUT" : "DELETE",
        headers: { "X-Library-Id": library.id },
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error("Like bijwerken mislukt");
      if (liked) {
        setKnownTracks((previous) => ({ ...previous, [id]: track }));
      } else {
        setKnownTracks((previous) => {
          const remaining = { ...previous };
          delete remaining[id];
          return remaining;
        });
      }
      setLibrary((previous) => {
        const remaining = previous.ids.filter((savedId) => savedId !== id);
        return { ...previous, ids: liked ? [id, ...remaining] : remaining };
      });
    } catch {
      setLikeErrors((previous) => ({ ...previous, [id]: true }));
    } finally {
      setPendingLikes((previous) => ({ ...previous, [id]: false }));
    }
  }

  async function searchTracks(event) {
    event.preventDefault();
    const term = query.trim();
    if (!term || search.status === "loading") return;

    setSearch({ status: "loading" });
    try {
      const url = new URL("/api/tracks/search", backendUrl);
      url.searchParams.set("q", term);
      const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
      if (response.status === 503) {
        setSearch({ status: "error", message: "Configureer de Spotify-gegevens in de backend om te zoeken." });
        return;
      }
      if (response.status === 502) {
        setSearch({ status: "error", message: "Spotify kon de zoekopdracht niet verwerken. Probeer het opnieuw." });
        return;
      }
      if (!response.ok) throw new Error("Zoekaanvraag mislukt");
      const data = await response.json();
      const tracks = (data.tracks?.items ?? []).filter((track) => /^[a-zA-Z0-9]{22}$/.test(track?.id ?? ""));
      setSearch({ status: "success", term, tracks });
    } catch {
      setSearch({ status: "error", message: "Zoeken is mislukt. Controleer of de Java-backend draait en probeer opnieuw." });
    }
  }

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Navigatie">
        <a className="brand" href="/">Spotify Clone</a>
        <a className="nav-link" href="#zoekveld">Zoeken</a>
        <a className="nav-link" href="#gelikete-nummers">Gelikete nummers</a>
      </aside>
      <main>
        <header className="intro">
          <p className="eyebrow">Spotify-catalogus</p>
          <h1>Zoek nummers</h1>
          <form className="search-form" onSubmit={searchTracks}>
            <label className="sr-only" htmlFor="zoekveld">Nummer of artiest</label>
            <input id="zoekveld" type="search" value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nummer of artiest" required />
            <button disabled={!query.trim() || search.status === "loading"}>Zoeken</button>
          </form>
        </header>
        <section className="results" aria-label="Zoekresultaten" aria-busy={search.status === "loading"}>
          <p className="status" role="status">
            {search.status === "idle" && "Vul een nummer of artiest in om te beginnen."}
            {search.status === "loading" && "Zoeken…"}
            {search.status === "error" && search.message}
            {search.status === "success" && (
              search.tracks.length
                ? `Resultaten voor ‘${search.term}’`
                : `Geen nummers gevonden voor ‘${search.term}’.`
            )}
          </p>
          {search.status === "success" && search.tracks.length > 0 && (
            <ul className="tracks">
              {search.tracks.map((track) => {
                const liked = library.ids?.includes(track.id);
                return (
                  <TrackRow key={track.id} track={track} spotifyId={track.id}>
                    <LikeButton liked={liked} trackName={track.name}
                      pending={pendingLikes[track.id]} error={likeErrors[track.id]}
                      disabled={library.status !== "ready"}
                      onClick={() => updateLike(track.id, !liked, track)} />
                  </TrackRow>
                );
              })}
            </ul>
          )}
        </section>
        <section className="results liked-section" aria-labelledby="gelikete-nummers"
          aria-busy={library.status === "loading"}>
          <h2 id="gelikete-nummers">Gelikete nummers</h2>
          {library.status === "loading" && <p className="status" role="status">Bibliotheek laden…</p>}
          {library.status === "error" && (
            <div>
              <p className="status" role="status">Gelikete nummers laden is mislukt.</p>
              <button className="track-action" type="button" onClick={() => {
                setLibrary({ status: "loading" });
                setLibraryAttempt((previous) => previous + 1);
              }}>Opnieuw proberen</button>
            </div>
          )}
          {library.status === "ready" && (
            library.ids.length === 0
              ? <p className="status">Je hebt nog geen nummers geliket.</p>
              : <ul className="tracks">
                {library.ids.slice(0, visibleCount).map((spotifyId) => (
                  <LikedTrackRow key={spotifyId} spotifyId={spotifyId} knownTrack={knownTracks[spotifyId]}
                    pending={pendingLikes[spotifyId]} error={likeErrors[spotifyId]}
                    onUnlike={() => updateLike(spotifyId, false)} />
                ))}
              </ul>
          )}
          {library.ids?.length > visibleCount && (
            <button className="track-action more-tracks" type="button"
              onClick={() => setVisibleCount((previous) => previous + pageSize)}>Meer tonen</button>
          )}
        </section>
      </main>
    </div>
  );
}
