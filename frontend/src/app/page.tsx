"use client";

import { useEffect, useState } from "react";
import { apiGet } from "@/lib/api";

type Game = { id: string; location: string; maxPlayers: number; startsAt: string };

export default function Home() {
  const [games, setGames] = useState<Game[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<Game[]>("/api/v1/games").then(setGames).catch((e: Error) => setError(e.message));
  }, []);

  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-3xl font-bold">Turfon</h1>
      <p className="mt-1 text-sm text-neutral-600">Frontend :3000 → Fastify backend :5000</p>
      <a href="/tournaments" className="mt-4 inline-block text-blue-700 underline">Discover tournaments →</a>
      <h2 className="mt-6 text-lg font-semibold">Games</h2>
      {error && <p className="mt-2 text-red-600">Backend error: {error}</p>}
      {!error && games === null && <p className="mt-2">Loading…</p>}
      {games?.length === 0 && <p className="mt-2">No games yet.</p>}
      <ul className="mt-2 space-y-2">
        {games?.map((g) => (
          <li key={g.id} className="rounded border bg-white p-3">
            {g.location} — up to {g.maxPlayers} players
          </li>
        ))}
      </ul>
    </main>
  );
}
