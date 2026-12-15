import "./globals.css";
import MusicPlayer from "./MusicPlayer";

export const metadata = {
  title: "Spotify Clone",
  description: "Zoek nummers in de Spotify-catalogus",
};

export default function RootLayout({ children }) {
  return (
    <html lang="nl">
      <body><MusicPlayer>{children}</MusicPlayer></body>
    </html>
  );
}
