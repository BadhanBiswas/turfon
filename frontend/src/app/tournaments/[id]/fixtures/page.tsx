"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiGet, apiSend } from "@/lib/api";
import {
  addMatchesToGoogleCalendar,
  downloadIcs,
  loadGoogleSignIn,
  type CalendarMatch,
} from "@/lib/google-calendar";

type TeamRef = { id: string; name: string };
type Match = {
  id: string;
  round: number;
  homeTeam: TeamRef;
  awayTeam: TeamRef;
  scheduledAt: string | null;
  venue: string | null;
  homeScore: number | null;
  awayScore: number | null;
};
type Row = {
  teamId: string;
  name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
};
type KnockoutInfo = {
  rounds: { round: number; label: string; byes: string[] }[];
  champion: { id: string; name: string } | null;
  canGenerateNext: boolean;
  waitingForRound: number | null;
};
type Fixtures = {
  tournamentName: string;
  format: string;
  canManage: boolean;
  approvedTeams: number;
  teamsChanged: boolean;
  matches: Match[];
  standings: Row[];
  knockout: KnockoutInfo | null;
};

const inputCls = "rounded-md border px-2 py-1 text-sm";
const pad = (n: number) => String(n).padStart(2, "0");

const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const showDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "Date not set";

function MatchCard({
  tournamentId,
  match,
  canManage,
  calendarMatch,
  calendarBusy,
  onAddToCalendar,
  onSaved,
  onError,
}: {
  tournamentId: string;
  match: Match;
  canManage: boolean;
  calendarMatch: CalendarMatch | null;
  calendarBusy: boolean;
  onAddToCalendar: (match: CalendarMatch) => void;
  onSaved: () => void;
  onError: (message: string) => void;
}) {
  const [when, setWhen] = useState(toLocalInput(match.scheduledAt));
  const [venue, setVenue] = useState(match.venue ?? "");
  const [home, setHome] = useState(match.homeScore === null ? "" : String(match.homeScore));
  const [away, setAway] = useState(match.awayScore === null ? "" : String(match.awayScore));
  const [saving, setSaving] = useState(false);

  async function save() {
    if ((home === "") !== (away === "")) {
      onError("Enter both scores, or leave both empty.");
      return;
    }
    const payload: Record<string, unknown> = {
      scheduledAt: when ? new Date(when).toISOString() : null,
      venue,
    };
    // Send the scores only when they changed, so a date change is never blocked by a locked result.
    const scoresChanged = home !== (match.homeScore === null ? "" : String(match.homeScore)) ||
      away !== (match.awayScore === null ? "" : String(match.awayScore));
    if (scoresChanged && home !== "" && away !== "") {
      payload.homeScore = Number(home);
      payload.awayScore = Number(away);
    }
    setSaving(true);
    try {
      await apiSend("PATCH", `/api/v1/tournaments/${tournamentId}/matches/${match.id}`, payload);
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  const played = match.homeScore !== null && match.awayScore !== null;

  return (
    <div className="space-y-2 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-2 font-medium">
        <span className="flex-1 text-right">{match.homeTeam.name}</span>
        <span className="rounded bg-gray-100 px-3 py-1 text-sm">
          {played ? `${match.homeScore} - ${match.awayScore}` : "vs"}
        </span>
        <span className="flex-1">{match.awayTeam.name}</span>
      </div>

      {!canManage ? (
        <p className="text-center text-sm text-muted-foreground">
          {showDate(match.scheduledAt)}
          {match.venue ? ` · ${match.venue}` : ""}
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={inputCls} />
          <input value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Venue" className={inputCls} />
          <input
            type="number"
            min={0}
            max={99}
            value={home}
            onChange={(e) => setHome(e.target.value)}
            placeholder="H"
            className={`${inputCls} w-16`}
          />
          <span>-</span>
          <input
            type="number"
            min={0}
            max={99}
            value={away}
            onChange={(e) => setAway(e.target.value)}
            placeholder="A"
            className={`${inputCls} w-16`}
          />
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-md bg-black px-3 py-1 text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      )}

      <div className="flex justify-center">
        <button
          type="button"
          disabled={!calendarMatch || calendarBusy}
          onClick={() => calendarMatch && onAddToCalendar(calendarMatch)}
          title={calendarMatch ? "" : "The organizer must set and save a date first"}
          className="rounded-md border px-3 py-1 text-xs font-medium disabled:opacity-50"
        >
          Add to Google Calendar
        </button>
      </div>
    </div>
  );
}

export default function FixturesPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Fixtures | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [calendarBusy, setCalendarBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await apiGet<Fixtures>(`/api/v1/tournaments/${id}/fixtures`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Load the Google sign-in script early, so the sign-in window opens straight after a click.
  useEffect(() => {
    loadGoogleSignIn().catch(() => undefined);
  }, []);

  async function run(path: string, success: string) {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await apiSend("POST", `/api/v1/tournaments/${id}/${path}`, {});
      setMessage(success);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  function generate() {
    if (data && data.matches.length > 0) {
      const ok = window.confirm("Generate again? This replaces all matches and clears the dates you set.");
      if (!ok) return;
    }
    run("fixtures", "Fixtures generated.");
  }

  const roundLabel = (round: number) =>
    data?.knockout?.rounds.find((r) => r.round === round)?.label ?? `Round ${round}`;

  function toCalendarMatch(m: Match): CalendarMatch | null {
    if (!m.scheduledAt || !data) return null;
    return {
      id: m.id,
      title: `${m.homeTeam.name} vs ${m.awayTeam.name} | ${data.tournamentName}`,
      startsAt: m.scheduledAt,
      venue: m.venue,
      description: `${data.tournamentName} - ${roundLabel(m.round)}`,
    };
  }

  const datedMatches = data
    ? data.matches.map(toCalendarMatch).filter((m): m is CalendarMatch => m !== null)
    : [];

  async function addToCalendar(list: CalendarMatch[]) {
    setError("");
    setMessage("");
    setCalendarBusy(true);
    try {
      const result = await addMatchesToGoogleCalendar(list);
      const parts: string[] = [];
      if (result.added) parts.push(`${result.added} added`);
      if (result.updated) parts.push(`${result.updated} already there and updated`);
      setMessage(`Google Calendar: ${parts.join(", ")}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add to Google Calendar.");
    } finally {
      setCalendarBusy(false);
    }
  }

  const isKnockout = data?.format === "KNOCKOUT";
  const supported = isKnockout || data?.format === "LEAGUE" || data?.format === "ROUND_ROBIN";
  const rounds = data ? [...new Set(data.matches.map((m) => m.round))] : [];
  const needsLogin = error.toLowerCase().includes("log in");

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <Link href="/tournaments" className="text-sm text-blue-600">← Back to tournaments</Link>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : !data ? (
        <p className="text-sm text-red-600">{error || "Could not load fixtures."}</p>
      ) : (
        <>
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Fixtures</h1>
              <p className="text-muted-foreground">
                {data.tournamentName} · {data.format.replace("_", " ").toLowerCase()} · {data.approvedTeams} approved
                teams
              </p>
            </div>
            {data.canManage && supported && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={generate}
                  disabled={busy}
                  className="rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
                >
                  {busy
                    ? "Please wait..."
                    : data.matches.length
                      ? "Generate again"
                      : isKnockout
                        ? "Generate first round"
                        : "Generate fixtures"}
                </button>
                {data.knockout?.canGenerateNext && (
                  <button
                    type="button"
                    onClick={() => run("fixtures/next-round", "Next round generated.")}
                    disabled={busy}
                    className="rounded-md border border-emerald-700 px-4 py-2 text-sm font-medium text-emerald-700 disabled:opacity-50"
                  >
                    Generate next round
                  </button>
                )}
              </div>
            )}
          </header>

          {error && (
            <p className="text-sm text-red-600">
              {error}{" "}
              {needsLogin && <Link href="/login" className="underline">Go to login</Link>}
            </p>
          )}
          {message && <p className="text-sm text-green-700">{message}</p>}

          {data.knockout?.champion && (
            <p className="rounded-lg bg-emerald-50 p-4 text-center text-lg font-semibold text-emerald-800">
              Champion: {data.knockout.champion.name}
            </p>
          )}

          {data.teamsChanged && data.canManage && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
              The approved teams changed after these fixtures were made. Press Generate again.
            </p>
          )}

          {isKnockout && data.canManage && data.knockout?.waitingForRound && (
            <p className="text-sm text-muted-foreground">
              Enter the score of every match in round {data.knockout.waitingForRound} to unlock the next round.
              A knockout match cannot end in a draw.
            </p>
          )}

          {!supported && (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              Fixtures for this format are coming soon. League, round robin and knockout work now.
            </p>
          )}

          {supported && data.matches.length === 0 && (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              {data.canManage
                ? "No fixtures yet. Approve at least 2 teams, then press the Generate button."
                : "The organizer has not published fixtures yet."}
            </p>
          )}

          {supported && datedMatches.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm">
              <span className="font-medium">Calendar</span>
              <button
                type="button"
                disabled={calendarBusy}
                onClick={() => addToCalendar(datedMatches)}
                className="rounded-md bg-black px-3 py-1 text-white disabled:opacity-50"
              >
                {calendarBusy ? "Adding..." : `Add all ${datedMatches.length} matches to Google Calendar`}
              </button>
              <button
                type="button"
                onClick={() => downloadIcs(datedMatches, "turfon-matches.ics")}
                className="rounded-md border px-3 py-1"
              >
                Download .ics file
              </button>
            </div>
          )}

          {supported && !isKnockout && data.matches.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-xl font-semibold">Standings</h2>
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-left">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Team</th>
                      <th className="px-3 py-2">P</th>
                      <th className="px-3 py-2">W</th>
                      <th className="px-3 py-2">D</th>
                      <th className="px-3 py-2">L</th>
                      <th className="px-3 py-2">GF</th>
                      <th className="px-3 py-2">GA</th>
                      <th className="px-3 py-2">GD</th>
                      <th className="px-3 py-2">Pts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.standings.map((r, i) => (
                      <tr key={r.teamId} className="border-t">
                        <td className="px-3 py-2">{i + 1}</td>
                        <td className="px-3 py-2 font-medium">{r.name}</td>
                        <td className="px-3 py-2">{r.played}</td>
                        <td className="px-3 py-2">{r.won}</td>
                        <td className="px-3 py-2">{r.drawn}</td>
                        <td className="px-3 py-2">{r.lost}</td>
                        <td className="px-3 py-2">{r.goalsFor}</td>
                        <td className="px-3 py-2">{r.goalsAgainst}</td>
                        <td className="px-3 py-2">{r.goalsFor - r.goalsAgainst}</td>
                        <td className="px-3 py-2 font-semibold">{r.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {rounds.map((round) => {
            const info = data.knockout?.rounds.find((r) => r.round === round);
            return (
              <section key={round} className="space-y-2">
                <h2 className="text-xl font-semibold">{info ? info.label : `Round ${round}`}</h2>
                {info && info.byes.length > 0 && (
                  <p className="text-sm text-muted-foreground">
                    Bye (goes straight to the next round): {info.byes.join(", ")}
                  </p>
                )}
                {data.matches
                  .filter((m) => m.round === round)
                  .map((m) => (
                    <MatchCard
                      key={m.id}
                      tournamentId={id}
                      match={m}
                      canManage={data.canManage}
                      calendarMatch={toCalendarMatch(m)}
                      calendarBusy={calendarBusy}
                      onAddToCalendar={(cm) => addToCalendar([cm])}
                      onSaved={() => {
                        setError("");
                        setMessage("Match saved.");
                        load();
                      }}
                      onError={(msg) => {
                        setMessage("");
                        setError(msg);
                      }}
                    />
                  ))}
              </section>
            );
          })}
        </>
      )}
    </main>
  );
}