"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import Account from "../Account";

export default function LoginPage() {
  const router = useRouter();
  const onUserChange = useCallback((user) => {
    if (user) router.replace("/zoeken");
  }, [router]);

  return (
    <main className="login-page">
      <div className="login-card">
        <p className="brand">Spotify Clone</p>
        <h1>Inloggen</h1>
        <Account onUserChange={onUserChange} />
      </div>
    </main>
  );
}
