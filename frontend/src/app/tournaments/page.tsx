"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/lib/api";

type Tournament = {
  id: string;
  name: string;
  venue: string;
  city: string;
  description: string;
  format: "KNOCKOUT" | "GROUP_KNOCKOUT" | "ROUND_ROBIN" | "LEAGUE";
  startsAt: string;
  registrationDeadline: string;
  maxTeams: number;
  entryFee: number;
  approvedTeams: number;
  status: "OPEN" | "CLOSED" | "UPCOMING";
};

const FORMAT_LABEL: Record<Tournament["format"], string> = {
  KNOCKOUT: "Knockout",
  GROUP_KNOCKOUT: "Group + knockout",
  ROUND_ROBIN: "Round robin",
  LEAGUE: "League",
};

const STATUS_LABEL: Record<Tournament["status"], string> = {
  OPEN: "Registration open",
  CLOSED: "Registration closed",
  UPCOMING: "Opens soon",
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const inputClass = "rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm";

export default function TournamentsPage() {
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");
  const [format, setFormat] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [tournaments, setTournaments] = useState<Tournament[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (location) params.set("location", location);
    if (format) params.set("format", format);
    if (status) params.set("status", status);
    if (from) params.set("from", from);
    if (to) params.set("to", to);

    // Wait a moment after typing so we don't call the backend on every key press.
    const timer = setTimeout(() => {
      apiGet<Tournament[]>(`/api/v1/tournaments?${params.toString()}`)
        .then((data) => {
          setTournaments(data);
          setError(null);
        })
        .catch((e: Error) => setError(e.message));
    }, 300);
    return () => clearTimeout(timer);
  }, [q, location, format, status, from, to]);

  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="text-3xl font-bold">Discover tournaments</h1>
      <p className="mt-1 text-neutral-700">Find a tournament by location, date, format and registration status.</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <input className={`${inputClass} min-w-64 flex-1`} placeholder="Search tournaments..." value={q} onChange={(e) => setQ(e.target.value)} />
        <input className={inputClass} placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} />
        <select className={inputClass} value={format} onChange={(e) => setFormat(e.target.value)}>
          <option value="">All formats</option>
          <option value="KNOCKOUT">Knockout</option>
          <option value="GROUP_KNOCKOUT">Group + knockout</option>
          <option value="ROUND_ROBIN">Round robin</option>
          <option value="LEAGUE">League</option>
        </select>
        <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="OPEN">Registration open</option>
          <option value="UPCOMING">Opens soon</option>
          <option value="CLOSED">Registration closed</option>
        </select>
        <input className={inputClass} type="date" aria-label="Starts from" value={from} onChange={(e) => setFrom(e.target.value)} />
        <input className={inputClass} type="date" aria-label="Starts until" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>

      {error && <p className="mt-6 text-red-600">Backend error: {error}</p>}
      {!error && tournaments === null && <p className="mt-6">Loading…</p>}
      {tournaments && (
        <p className="mt-6 text-sm text-neutral-700">
          {tournaments.length} {tournaments.length === 1 ? "tournament" : "tournaments"} found
        </p>
      )}

      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tournaments?.map((t) => (
          <li key={t.id} className="rounded-xl border border-blue-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-lg font-semibold">{t.name}</h2>
              <span className="shrink-0 rounded border border-neutral-200 px-2 py-0.5 text-xs">{STATUS_LABEL[t.status]}</span>
            </div>
            <p className="mt-2 text-sm">{t.venue}, {t.city}</p>
            <p className="text-sm text-neutral-700">{t.description}</p>
            <dl className="mt-3 grid grid-cols-2 gap-y-1 text-sm">
              <dt>Format</dt><dd>{FORMAT_LABEL[t.format]}</dd>
              <dt>Starts</dt><dd>{formatDate(t.startsAt)}</dd>
              <dt>Register by</dt><dd>{formatDate(t.registrationDeadline)}</dd>
              <dt>Teams</dt><dd>{t.approvedTeams}/{t.maxTeams} approved</dd>
              <dt>Entry fee</dt><dd>{t.entryFee === 0 ? "Free" : `৳${t.entryFee}`}</dd>
            </dl>
            <div className="mt-3 flex gap-3 text-sm">
              {t.status === "OPEN" && (
                <Link href={`/tournaments/${t.id}/register`} className="rounded-lg bg-blue-600 px-3 py-1 text-white">Register team</Link>
              )}
              <Link href={`/tournaments/${t.id}/manage`} className="rounded-lg border border-neutral-200 px-3 py-1">Manage</Link>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
