"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiGet, apiSend } from "@/lib/api";

type TeamRow = {
  id: string;
  name: string;
  captain: string;
  players: number;
  isFull: boolean;
  joined: boolean;
};

const MAX_TEAM_SIZE = 20; // must match MAX_TEAM_SIZE in teams.service.ts

export default function JoinTeamPage() {
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    try {
      setTeams(await apiGet<TeamRow[]>("/api/v1/teams"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function join(team: TeamRow) {
    setError("");
    setMessage("");
    try {
      await apiSend("POST", `/api/v1/teams/${team.id}/join`, {});
      setMessage(`You joined ${team.name}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  const needsLogin = error.toLowerCase().includes("log in");

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <Link href="/tournaments" className="text-sm text-blue-600">← Back to tournaments</Link>
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Join a team</h1>
        <Link href="/teams" className="text-sm text-blue-600">My teams</Link>
      </div>

      {error && (
        <p className="text-sm text-red-600">
          {error}{" "}
          {needsLogin && <Link href="/login" className="underline">Go to login</Link>}
        </p>
      )}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : teams.length === 0 && !error ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No teams yet. Create the first one from My teams.
        </p>
      ) : (
        teams.map((t) => (
          <section key={t.id} className="flex items-center justify-between rounded-lg border p-4">
            <div>
              <h2 className="font-semibold">{t.name}</h2>
              <p className="text-sm text-muted-foreground">
                Captain: {t.captain} · {t.players}/{MAX_TEAM_SIZE} players
              </p>
            </div>
            <button
              type="button"
              disabled={t.joined || t.isFull}
              onClick={() => join(t)}
              className="rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              {t.joined ? "Joined" : t.isFull ? "Full" : "Join"}
            </button>
          </section>
        ))
      )}
    </main>
  );
}