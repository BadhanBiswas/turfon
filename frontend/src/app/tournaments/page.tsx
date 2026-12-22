import { Suspense } from "react";
import Link from "next/link";
import { ManageButton } from "@/components/tournaments/manage-button";
import { NavButtons } from "@/components/tournaments/nav-buttons";
import { TournamentCard } from "@/components/tournaments/tournament-card";
import { TournamentFilters } from "@/components/tournaments/tournament-filters";
import { getTournaments } from "@/lib/data/tournaments";
import { parseTournamentFilters } from "@/lib/validations/tournament";

export const metadata = { title: "Discover tournaments | Turfon" };

type SearchParams = Record<string, string | string[] | undefined>;

export default async function TournamentsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const filters = parseTournamentFilters(await searchParams);
  const tournaments = await getTournaments(filters);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <header className="space-y-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Discover tournaments</h1>
          <p className="text-muted-foreground">
            Find a tournament by location, date, format and registration status.
          </p>
        </div>
        <NavButtons />
      </header>

      <Suspense>
        <TournamentFilters />
      </Suspense>

      {tournaments.length === 0 ? (
        <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
          No tournaments match your filters.
        </p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {tournaments.length} tournament{tournaments.length === 1 ? "" : "s"} found
          </p>
          <div className="grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tournaments.map((t) => (
              <div key={t.id} className="flex flex-col gap-2">
                <TournamentCard tournament={t} />
                <Link
                  href={`/tournaments/${t.id}/fixtures`}
                  className="block rounded-md border px-4 py-2 text-center text-sm font-medium"
                >
                  Fixtures
                </Link>
                <ManageButton tournamentId={t.id} organizerId={t.organizerId} />
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}