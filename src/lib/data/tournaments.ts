import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma"; // adjust if your Prisma client lives elsewhere
import type { TournamentFilters } from "@/lib/validations/tournament";

export type RegistrationStatus = "OPEN" | "UPCOMING" | "CLOSED";

/** Registration status is derived from dates, so it never goes stale. */
export function getRegistrationStatus(
  t: { registrationOpensAt: Date; registrationDeadline: Date },
  now = new Date()
): RegistrationStatus {
  if (now < t.registrationOpensAt) return "UPCOMING";
  if (now > t.registrationDeadline) return "CLOSED";
  return "OPEN";
}

export async function getTournaments(filters: TournamentFilters) {
  const now = new Date();
  const and: Prisma.TournamentWhereInput[] = [];

  if (filters.q) {
    and.push({
      OR: [
        { name: { contains: filters.q, mode: "insensitive" } },
        { description: { contains: filters.q, mode: "insensitive" } },
        { venue: { contains: filters.q, mode: "insensitive" } },
      ],
    });
  }

  if (filters.location) {
    and.push({
      OR: [
        { location: { contains: filters.location, mode: "insensitive" } },
        { venue: { contains: filters.location, mode: "insensitive" } },
      ],
    });
  }

  if (filters.format) and.push({ format: filters.format });

  if (filters.from) and.push({ startDate: { gte: filters.from } });
  if (filters.to) {
    const end = new Date(filters.to);
    end.setUTCHours(23, 59, 59, 999);
    and.push({ startDate: { lte: end } });
  }

  if (filters.status === "OPEN") {
    and.push({
      registrationOpensAt: { lte: now },
      registrationDeadline: { gte: now },
    });
  } else if (filters.status === "UPCOMING") {
    and.push({ registrationOpensAt: { gt: now } });
  } else if (filters.status === "CLOSED") {
    and.push({ registrationDeadline: { lt: now } });
  }

  return prisma.tournament.findMany({
    where: and.length ? { AND: and } : undefined,
    orderBy: { startDate: "asc" },
    take: 50,
  });
}
