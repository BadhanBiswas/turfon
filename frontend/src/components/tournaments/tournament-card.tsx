import Link from "next/link";
import type { Tournament } from "@/lib/data/tournaments";
import { FORMAT_LABELS } from "@/lib/validations/tournament";
import { CalendarDays, Clock, MapPin, Trophy, Users } from "lucide-react";

const STATUS_STYLES = {
  OPEN: { label: "Registration open", className: "bg-white text-emerald-700" },
  UPCOMING: { label: "Opens soon", className: "bg-amber-100 text-amber-800" },
  CLOSED: { label: "Registration closed", className: "bg-slate-900/60 text-white" },
};

const fmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function TournamentCard({ tournament }: { tournament: Tournament }) {
  const status = STATUS_STYLES[tournament.status];
  const entryFee = Number(tournament.entryFee);

  const details = [
    { icon: CalendarDays, label: "Starts", value: fmt.format(new Date(tournament.startDate)) },
    { icon: Clock, label: "Register by", value: fmt.format(new Date(tournament.registrationDeadline)) },
    { icon: Users, label: "Teams", value: `${tournament.approvedTeams} / ${tournament.maxTeams}` },
    { icon: Trophy, label: "Format", value: FORMAT_LABELS[tournament.format] },
  ];

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <div className="bg-gradient-to-br from-emerald-600 to-teal-800 p-5 text-white">
        <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}>
          {status.label}
        </span>
        <h3 className="mt-3 text-xl font-bold leading-snug">{tournament.name}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-emerald-50">
          <MapPin className="h-4 w-4 shrink-0" />
          {tournament.venue ? `${tournament.venue}, ` : ""}
          {tournament.location}
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        {tournament.description && (
          <p className="line-clamp-2 text-sm text-slate-600">{tournament.description}</p>
        )}

        <dl className="grid grid-cols-2 gap-3">
          {details.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-xl bg-slate-50 p-3">
              <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                <Icon className="h-3.5 w-3.5 text-emerald-600" />
                {label}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-sm text-slate-500">Entry fee</span>
          <span className="text-2xl font-bold text-emerald-700">
            {entryFee === 0 ? "Free" : `\u09F3${entryFee.toLocaleString("en-US")}`}
          </span>
        </div>

        <Link
          href={`/tournaments/${tournament.id}/register`}
          className="rounded-xl bg-emerald-600 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-emerald-700"
        >
          Register
        </Link>
      </div>
    </article>
  );
}