import "./globals.css";

export const metadata = {
  title: "Spotify Clone",
  description: "Zoek nummers in de Spotify-catalogus",
};

export default function RootLayout({ children }) {
  return (
    <html lang="nl">
      <body>{children}</body>
    </html>
  );
}
