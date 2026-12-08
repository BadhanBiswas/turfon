"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import DemoUserPicker from "@/components/DemoUserPicker";
import { apiGet, apiSend } from "@/lib/api";
import { formatDate, REGISTRATION_LABEL, type RegistrationStatus, type TournamentSummary } from "@/features/registrations/types";

type Registration = {
  id: string;
  status: RegistrationStatus;
  note: string | null;
  createdAt: string;
  team: { id: string; name: string };
  registeredBy: { name: string; email: string };
};
type RegistrationList = { maxTeams: number; approvedCount: number; registrations: Registration[] };

const FILTERS: { value: "" | RegistrationStatus; label: string }[] = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

export default function ManageRegistrationsPage() {
  const { id } = useParams<{ id: string }>();
  const [userId, setUserId] = useState("");
  const [tournament, setTournament] = useState<TournamentSummary | null>(null);
  const [filter, setFilter] = useState<"" | RegistrationStatus>("PENDING");
  const [list, setList] = useState<RegistrationList | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    apiGet<TournamentSummary>(`/api/v1/tournaments/${id}`).then(setTournament).catch(() => undefined);
    apiGet<RegistrationList>(`/api/v1/tournaments/${id}/registrations${filter ? `?status=${filter}` : ""}`)
      .then((data) => {
        setList(data);
        setError(null);
      })
      .catch((e: Error) => {
        setList(null);
        setError(e.message);
      });
  }, [id, filter]);

  useEffect(() => {
    if (userId) load();
  }, [userId, load]);

  const decide = async (registrationId: string, status: "APPROVED" | "REJECTED") => {
    try {
      await apiSend("PATCH", `/api/v1/tournaments/${id}/registrations/${registrationId}`, { status, note: notes[registrationId] });
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <main className="mx-auto max-w-4xl p-6">
      <Link href="/tournaments" className="text-sm text-blue-700">← Back to tournaments</Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Manage registrations</h1>
          {tournament && <p className="mt-1 text-neutral-700">{tournament.name} · Starts {formatDate(tournament.startDate)}</p>}
        </div>
        <DemoUserPicker onChange={setUserId} />
      </div>

      {error && <p className="mt-4 text-red-600">{error}</p>}

      {list && (
        <>
          <p className="mt-4 text-sm text-neutral-700">{list.approvedCount}/{list.maxTeams} teams approved</p>
          <div className="mt-3 flex gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className={`rounded-lg border px-3 py-1 text-sm ${filter === f.value ? "border-blue-600 bg-blue-600 text-white" : "border-neutral-200 bg-white"}`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {list.registrations.length === 0 && <p className="mt-6 text-neutral-700">No registrations found.</p>}
          <ul className="mt-4 space-y-3">
            {list.registrations.map((r) => (
              <li key={r.id} className="rounded-xl border border-blue-200 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-semibold">{r.team.name}</h2>
                    <p className="text-sm text-neutral-700">Registered by {r.registeredBy.name} on {formatDate(r.createdAt)}</p>
                  </div>
                  <span className="shrink-0 rounded border border-neutral-200 px-2 py-0.5 text-xs">{REGISTRATION_LABEL[r.status]}</span>
                </div>
                {r.note && <p className="mt-2 text-sm text-neutral-700">Note: {r.note}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <input
                    className="min-w-48 flex-1 rounded-lg border border-neutral-200 px-3 py-1 text-sm"
                    placeholder="Optional note (e.g. reason for rejection)"
                    value={notes[r.id] ?? ""}
                    onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                  />
                  {r.status !== "APPROVED" && (
                    <button className="rounded-lg bg-green-600 px-3 py-1 text-sm text-white" onClick={() => decide(r.id, "APPROVED")}>Approve</button>
                  )}
                  {r.status !== "REJECTED" && (
                    <button className="rounded-lg bg-red-600 px-3 py-1 text-sm text-white" onClick={() => decide(r.id, "REJECTED")}>Reject</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
