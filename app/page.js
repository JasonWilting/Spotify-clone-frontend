"use client";

import { useState } from "react";

const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function Home() {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState({ status: "idle" });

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
      setSearch({ status: "success", term, tracks: (data.tracks?.items ?? []).filter(Boolean) });
    } catch {
      setSearch({ status: "error", message: "Zoeken is mislukt. Controleer of de Java-backend draait en probeer opnieuw." });
    }
  }

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Navigatie">
        <a className="brand" href="/">Spotify Clone</a>
        <a className="nav-link" href="#zoekveld">Zoeken</a>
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
                const cover = track.album?.images?.[0]?.url;
                return (
                  <li className="track" key={track.id}>
                    {cover ? <img src={cover} width="48" height="48" alt="" /> : <span className="cover-placeholder" />}
                    <div className="track-info">
                      <strong>{track.name}</strong>
                      <span>{track.artists?.map((artist) => artist.name).join(", ")}</span>
                    </div>
                    {track.external_urls?.spotify && (
                      <a href={track.external_urls.spotify} target="_blank" rel="noreferrer">Open in Spotify</a>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
