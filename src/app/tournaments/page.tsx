import { Suspense } from "react";
import { TournamentCard } from "@/components/tournaments/tournament-card";
import { TournamentFilters } from "@/components/tournaments/tournament-filters";
import { getTournaments } from "@/lib/data/tournaments";
import { parseTournamentFilters } from "@/lib/validations/tournament";

export const metadata = { title: "Discover tournaments | Turfon" };

type SearchParams = Record<string, string | string[] | undefined>;

export default async function TournamentsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams> | SearchParams; // Promise in Next 15, plain object in Next 14
}) {
  const filters = parseTournamentFilters(await searchParams);
  const tournaments = await getTournaments(filters);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Discover tournaments</h1>
        <p className="text-muted-foreground">
          Find a tournament by location, date, format and registration status.
        </p>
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tournaments.map((t) => (
              <TournamentCard key={t.id} tournament={t} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}