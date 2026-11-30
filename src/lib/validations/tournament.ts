import { z } from "zod";

export const TOURNAMENT_FORMATS = [
  "KNOCKOUT",
  "ROUND_ROBIN",
  "LEAGUE",
  "GROUP_KNOCKOUT",
] as const;

export const REGISTRATION_STATUSES = ["OPEN", "UPCOMING", "CLOSED"] as const;

export const FORMAT_LABELS: Record<(typeof TOURNAMENT_FORMATS)[number], string> = {
  KNOCKOUT: "Knockout",
  ROUND_ROBIN: "Round robin",
  LEAGUE: "League",
  GROUP_KNOCKOUT: "Group + knockout",
};

export const tournamentFiltersSchema = z.object({
  q: z.string().trim().max(100).optional(),
  location: z.string().trim().max(100).optional(),
  format: z.enum(TOURNAMENT_FORMATS).optional(),
  status: z.enum(REGISTRATION_STATUSES).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type TournamentFilters = z.infer<typeof tournamentFiltersSchema>;

/** Turns raw URL search params into validated filters. Bad/empty values are dropped. */
export function parseTournamentFilters(
  raw: Record<string, string | string[] | undefined>
): TournamentFilters {
  const result: Record<string, unknown> = {};

  // Validate each field on its own so one bad value doesn't wipe the others.
  for (const key of Object.keys(tournamentFiltersSchema.shape) as Array<
    keyof TournamentFilters
  >) {
    const value = Array.isArray(raw[key]) ? raw[key]![0] : (raw[key] as string | undefined);
    if (!value || value.trim() === "" || value === "all") continue;

    const parsed = tournamentFiltersSchema.shape[key].safeParse(value);
    if (parsed.success && parsed.data !== undefined) result[key] = parsed.data;
  }
  return result as TournamentFilters;
}