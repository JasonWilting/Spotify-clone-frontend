"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const PlaybackContext = createContext(null);

export function usePlayback() {
  return useContext(PlaybackContext);
}

export default function MusicPlayer({ children }) {
  const [selected, setSelected] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const pathname = usePathname();
  const signedOut = pathname === "/inloggen" || pathname === "/";

  useEffect(() => {
    if (signedOut) setSelected(null);
  }, [signedOut]);

  function selectTrack(id, name) {
    if (!/^[a-zA-Z0-9]{22}$/.test(id)) return;
    if (selected?.id === id) return;
    setLoaded(false);
    setSelected({ id, name: name || "Geselecteerd nummer" });
  }

  return <PlaybackContext.Provider value={{ selectTrack, selectedId: signedOut ? null : selected?.id }}>
    {children}
    {selected && !signedOut && <section className="music-player" aria-label="Muziekspeler">
      <div className="music-player-heading">
        <strong>{selected.name}</strong>
        <button type="button" className="track-action" onClick={() => setSelected(null)}>Speler sluiten</button>
      </div>
      <p className="music-player-hint">Druk op afspelen in de Spotify-speler. Spotify bepaalt de beschikbare afspeelduur; zonder Spotify-login hoor je mogelijk alleen een preview.</p>
      {!loaded && <p role="status">Spotify-speler laden…</p>}
      <iframe key={`${selected.id}-${attempt}`} title={`Spotify-speler: ${selected.name}`}
        src={`https://open.spotify.com/embed/track/${selected.id}?utm_source=generator&theme=0`}
        width="100%" height="152" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen onLoad={() => setLoaded(true)} />
      <div className="music-player-help">
        <span>Geen geluid? Controleer je browser en Spotify-login.</span>
        <button type="button" className="track-action" onClick={() => { setLoaded(false); setAttempt((value) => value + 1); }}>Speler herladen</button>
        <a href={`https://open.spotify.com/track/${selected.id}`} target="_blank" rel="noreferrer">Open in Spotify</a>
      </div>
    </section>}
  </PlaybackContext.Provider>;
}
