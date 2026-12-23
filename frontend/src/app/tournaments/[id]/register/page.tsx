"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend } from "@/lib/api";
import { formatDate, REGISTRATION_LABEL, type RegistrationStatus, type TournamentSummary } from "@/features/registrations/types";

type MyTeam = { id: string; name: string; registration: { id: string; status: RegistrationStatus; note: string | null } | null };

export default function RegisterTeamPage() {
  const { id } = useParams<{ id: string }>();
  const [tournament, setTournament] = useState<TournamentSummary | null>(null);
  const [teams, setTeams] = useState<MyTeam[] | null>(null);
  const [teamId, setTeamId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    apiGet<TournamentSummary>(`/api/v1/tournaments/${id}`).then(setTournament).catch((e: Error) => setError(e.message));
    apiGet<MyTeam[]>(`/api/v1/tournaments/${id}/my-teams`)
      .then((list) => {
        setTeams(list);
        setError(null);
      })
      .catch((e: Error) => {
        setTeams([]);
        setError(e.message);
      });
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const available = teams?.filter((t) => !t.registration || t.registration.status === "REJECTED") ?? [];
  const needsLogin = (error ?? "").toLowerCase().includes("log in");

  const submit = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await apiSend("POST", `/api/v1/tournaments/${id}/register`, { teamId });
      setMessage("Registration submitted. The organizer will approve or reject it.");
      setTeamId("");
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl p-6">
      <Link href="/tournaments" className="text-sm text-blue-700">← Back to tournaments</Link>
      <div className="mt-4">
        <h1 className="text-3xl font-bold">Register your team</h1>
      </div>

      {tournament && (
        <div className="mt-4 rounded-xl border border-blue-200 bg-white p-4 text-sm">
          <h2 className="text-lg font-semibold">{tournament.name}</h2>
          <p>{tournament.venue}, {tournament.location}</p>
          <p className="text-neutral-700">
            Starts {formatDate(tournament.startDate)} · Register by {formatDate(tournament.registrationDeadline)} ·{" "}
            {tournament.approvedTeams}/{tournament.maxTeams} teams approved ·{" "}
            {tournament.entryFee === 0 ? "Free" : `৳${tournament.entryFee}`}
          </p>
        </div>
      )}

      {error && (
        <p className="mt-4 text-red-600">
          {error}{" "}
          {needsLogin && <Link href="/login" className="underline">Go to login</Link>}
        </p>
      )}
      {message && <p className="mt-4 text-green-700">{message}</p>}
      {teams === null && !error && <p className="mt-4">Loading…</p>}

      {teams && teams.length === 0 && !needsLogin && (
        <div className="mt-4 text-neutral-700">
          <p>
            Only a team captain can register a team, and you are not the captain of any team.
            Create your own team or join one first.
          </p>
          <div className="mt-3 flex gap-2">
            <Link href="/teams" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white">Create a team</Link>
            <Link href="/teams/join" className="rounded-lg border border-neutral-300 px-4 py-2 text-sm">Join a team</Link>
          </div>
        </div>
      )}

      {teams && teams.length > 0 && (
        <section className="mt-6">
          <h2 className="font-semibold">Your teams</h2>
          <ul className="mt-2 space-y-2">
            {teams.map((t) => (
              <li key={t.id} className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm">
                <span>{t.name}</span>
                <span className="text-neutral-700">
                  {t.registration ? REGISTRATION_LABEL[t.registration.status] : "Not registered"}
                  {t.registration?.status === "REJECTED" && t.registration.note ? ` — ${t.registration.note}` : ""}
                </span>
              </li>
            ))}
          </ul>

          {available.length > 0 && tournament?.status === "OPEN" && (
            <div className="mt-4 flex flex-wrap gap-3">
              <select className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
                <option value="">Select a team</option>
                {available.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              <button
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50"
                disabled={!teamId || busy}
                onClick={submit}
              >
                {busy ? "Submitting…" : "Register team"}
              </button>
            </div>
          )}
          {tournament && tournament.status !== "OPEN" && (
            <p className="mt-4 text-sm text-neutral-700">Registration is {tournament.status === "CLOSED" ? "closed" : "not open yet"} for this tournament.</p>
          )}
        </section>
      )}
    </main>
  );
}