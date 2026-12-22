"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiGet, apiSend } from "@/lib/api";

type Member = { userId: string; name: string | null; email: string; role: "CAPTAIN" | "MEMBER" };
type Team = { id: string; name: string; myRole: "CAPTAIN" | "MEMBER"; members: Member[] };

const MAX_TEAM_SIZE = 20; // must match MAX_TEAM_SIZE in teams.service.ts
const inputCls = "w-full rounded-md border px-3 py-2 text-sm";

export default function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [identifiers, setIdentifiers] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      setTeams(await apiGet<Team[]>("/api/v1/teams/mine"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function createTeam(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");
    setSaving(true);
    try {
      await apiSend("POST", "/api/v1/teams", { name });
      setName("");
      setMessage("Team created. You are the captain.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function addPlayer(teamId: string) {
    setMessage("");
    setError("");
    try {
      await apiSend("POST", `/api/v1/teams/${teamId}/members`, { identifier: identifiers[teamId] ?? "" });
      setIdentifiers((s) => ({ ...s, [teamId]: "" }));
      setMessage("Player added.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  const needsLogin = error.toLowerCase().includes("log in");

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <Link href="/tournaments" className="text-sm text-blue-600">← Back to tournaments</Link>
      <h1 className="text-3xl font-bold tracking-tight">My teams</h1>

      {error && (
        <p className="text-sm text-red-600">
          {error}{" "}
          {needsLogin && <Link href="/login" className="underline">Go to login</Link>}
        </p>
      )}
      {message && <p className="text-sm text-green-700">{message}</p>}

      <form onSubmit={createTeam} className="space-y-2 rounded-lg border p-4">
        <h2 className="text-lg font-semibold">Create a team</h2>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="Team name"
          className={inputCls}
        />
        <p className="text-xs text-muted-foreground">
          You become the captain. Other players can join from the Join a team page.
        </p>
        <button disabled={saving} className="rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50">
          {saving ? "Creating..." : "Create team"}
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : teams.length === 0 && !error ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          You are not in any team yet. Create one above, and you become its captain.
        </p>
      ) : (
        teams.map((t) => (
          <section key={t.id} className="space-y-3 rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{t.name}</h2>
              <span className="text-xs text-muted-foreground">
                {t.members.length}/{MAX_TEAM_SIZE} players · You are {t.myRole.toLowerCase()}
              </span>
            </div>
            <ul className="space-y-1 text-sm">
              {t.members.map((m) => (
                <li key={m.userId}>
                  {m.name ?? m.email} <span className="text-muted-foreground">({m.role.toLowerCase()})</span>
                </li>
              ))}
            </ul>
            {t.myRole === "CAPTAIN" && t.members.length < MAX_TEAM_SIZE && (
              <div className="flex gap-2">
                <input
                  value={identifiers[t.id] ?? ""}
                  onChange={(e) => setIdentifiers((s) => ({ ...s, [t.id]: e.target.value }))}
                  placeholder="Add another player: email or phone"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => addPlayer(t.id)}
                  className="rounded-md border px-4 py-2 text-sm"
                >
                  Add player
                </button>
              </div>
            )}
          </section>
        ))
      )}
    </main>
  );
}