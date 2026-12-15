# Spotify Clone Frontend

Next.js-frontend met JavaScript, de App Router en gewone CSS.

## Lokaal starten

Open de map in je editor en gebruik Node.js met npm. Voer in de terminal uit:

```powershell
npm ci
npm run dev
```

Open [de frontend](http://localhost:3000). Start de Spring Boot-backend via IntelliJ op poort 8080. Configureer de Spotify Client ID en Client Secret in de backend om echte zoekresultaten op te halen.

De frontend gebruikt `GET /api/tracks/search?q=...`. Draait de backend op een ander adres, kopieer dan `.env.example` naar `.env.local` en wijzig `BACKEND_URL`. Herstart Next.js na de wijziging. Draait de frontend op een andere origin, stel dan `FRONTEND_ORIGIN` in bij de backend.

Controleer de productiebuild met `npm run build`.

## Muziek beluisteren

Op de branch `music-control` heeft ieder nummer in zoekresultaten, gelikete nummers en playlists een knop **Beluisteren**. Klik daarna op afspelen in de Spotify-speler onderaan. De speler blijft tijdens navigatie beschikbaar; sluiten of uitloggen stopt de weergave. Bij problemen kun je de speler herladen of het nummer in Spotify openen.

De officiële Spotify Embed verzorgt het geluid en de afspeelknoppen. Spotify bepaalt of je een preview of het volledige nummer kunt horen, afhankelijk van onder andere Spotify-login, account en browser. Inloggen in deze app logt je niet in bij Spotify. Er is geen extra SDK-configuratie nodig.

## Docker

De Dockerfile bouwt een zelfstandige Next.js-server. Start de volledige applicatie vanuit de backendrepository met `docker compose up -d --build --wait`. Zie DOCKER.md in de backendrepository voor de frontendlocatie en configuratie.
