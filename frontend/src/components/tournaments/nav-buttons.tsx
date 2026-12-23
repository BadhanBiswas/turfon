"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { authGet } from "@/lib/api";

const btn = "rounded-md bg-black px-4 py-2 text-sm font-medium text-white";

export function NavButtons() {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    authGet("/api/v1/auth/me")
      .then(() => setLoggedIn(true))
      .catch(() => setLoggedIn(false));
  }, []);

  return (
    <nav className="flex flex-wrap gap-2">
      <Link href="/tournaments/new" className={btn}>Organize a tournament</Link>
      <Link href="/teams" className={btn}>My teams</Link>
      <Link href="/teams/join" className={btn}>Join a team</Link>
      {loggedIn === false && <Link href="/login" className={btn}>Login</Link>}
    </nav>
  );
}