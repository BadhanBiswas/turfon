import { apiGet } from "@/lib/api";
import type { TournamentFilters } from "@/lib/validations/tournament";

export type RegistrationStatus = "OPEN" | "UPCOMING" | "CLOSED";

// Shape of one tournament as sent by the backend (dates arrive as text).
export type Tournament = {
  id: string;
  name: string;
  description: string | null;
  location: string;
  venue: string | null;
  format: "KNOCKOUT" | "ROUND_ROBIN" | "LEAGUE" | "GROUP_KNOCKOUT";
  startDate: string;
  registrationOpensAt: string;
  registrationDeadline: string;
  maxTeams: number;
  entryFee: number;
  approvedTeams: number;
  status: RegistrationStatus;
  organizerId: string | null;
};

const toDay = (d: Date) => d.toISOString().slice(0, 10);

export async function getTournaments(filters: TournamentFilters) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.location) params.set("location", filters.location);
  if (filters.format) params.set("format", filters.format);
  if (filters.status) params.set("status", filters.status);
  if (filters.from) params.set("from", toDay(filters.from));
  if (filters.to) params.set("to", toDay(filters.to));

  const query = params.toString();
  return apiGet<Tournament[]>(`/api/v1/tournaments${query ? `?${query}` : ""}`);
}