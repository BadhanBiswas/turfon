import type { FastifyInstance } from "fastify";
import type { Prisma, TournamentFormat } from "@prisma/client";
import type { ActingUser } from "../../middlewares/demo-auth.js";
import { AppError } from "../../utils/errors.js";

export type TournamentStatus = "OPEN" | "CLOSED" | "UPCOMING";

export type TournamentFilters = {
  q?: string;
  location?: string;
  format?: string;
  status?: string;
  from?: string;
  to?: string;
};

const FORMATS: TournamentFormat[] = ["KNOCKOUT", "GROUP_KNOCKOUT", "ROUND_ROBIN", "LEAGUE"];

const getStatus = (t: { registrationOpensAt: Date; registrationDeadline: Date }, now: Date): TournamentStatus => {
  if (now > t.registrationDeadline) return "CLOSED";
  if (now < t.registrationOpensAt) return "UPCOMING";
  return "OPEN";
};

const parseDate = (value?: string) => {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

export const getAllTournaments = async (app: FastifyInstance, filters: TournamentFilters) => {
  const now = new Date();
  const and: Prisma.TournamentWhereInput[] = [];

  if (filters.q?.trim()) {
    const q = filters.q.trim();
    and.push({
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ],
    });
  }
  if (filters.location?.trim()) {
    const loc = filters.location.trim();
    and.push({
      OR: [
        { location: { contains: loc, mode: "insensitive" } },
        { venue: { contains: loc, mode: "insensitive" } },
      ],
    });
  }
  if (filters.format && FORMATS.includes(filters.format as TournamentFormat)) {
    and.push({ format: filters.format as TournamentFormat });
  }
  if (filters.status === "OPEN") {
    and.push({ registrationOpensAt: { lte: now }, registrationDeadline: { gte: now } });
  } else if (filters.status === "CLOSED") {
    and.push({ registrationDeadline: { lt: now } });
  } else if (filters.status === "UPCOMING") {
    and.push({ registrationOpensAt: { gt: now } });
  }
  const from = parseDate(filters.from);
  const to = parseDate(filters.to);
  if (from) and.push({ startDate: { gte: from } });
  if (to) {
    const endOfDay = new Date(to);
    endOfDay.setHours(23, 59, 59, 999);
    and.push({ startDate: { lte: endOfDay } });
  }

  const tournaments = await app.prisma.tournament.findMany({
    where: and.length ? { AND: and } : undefined,
    orderBy: { startDate: "asc" },
    include: { _count: { select: { registrations: { where: { status: "APPROVED" } } } } },
  });

  return tournaments.map(({ _count, ...t }) => ({ ...t, approvedTeams: _count.registrations, status: getStatus(t, now) }));
};

export const getTournamentById = async (app: FastifyInstance, id: string) => {
  const t = await app.prisma.tournament.findUnique({
    where: { id },
    include: { _count: { select: { registrations: { where: { status: "APPROVED" } } } } },
  });
  if (!t) return null;
  const { _count, ...rest } = t;
  return { ...rest, approvedTeams: _count.registrations, status: getStatus(t, new Date()) };
};

// ---------- Create tournament (organizer) ----------

const reqString = (v: unknown, label: string) => {
  if (typeof v !== "string" || !v.trim()) throw new AppError(`${label} is required`, 400, "VALIDATION_ERROR");
  return v.trim();
};

const reqDate = (v: unknown, label: string) => {
  const d = new Date(String(v ?? ""));
  if (Number.isNaN(d.getTime())) throw new AppError(`${label} must be a valid date`, 400, "VALIDATION_ERROR");
  return d;
};

export const createTournament = async (app: FastifyInstance, user: ActingUser, body: Record<string, unknown>) => {
  const name = reqString(body.name, "Name");
  const location = reqString(body.location, "Location");
  const format = body.format as TournamentFormat;
  if (!FORMATS.includes(format)) throw new AppError("Invalid format", 400, "VALIDATION_ERROR");

  const startDate = reqDate(body.startDate, "Start date");
  const registrationOpensAt = reqDate(body.registrationOpensAt, "Registration opens");
  const registrationDeadline = reqDate(body.registrationDeadline, "Registration deadline");
  if (registrationOpensAt >= registrationDeadline) {
    throw new AppError("Registration deadline must be after it opens", 400, "VALIDATION_ERROR");
  }
  if (registrationDeadline > startDate) {
    throw new AppError("Registration must close before the tournament starts", 400, "VALIDATION_ERROR");
  }

  const maxTeams = Number(body.maxTeams);
  if (!Number.isInteger(maxTeams) || maxTeams < 2) {
    throw new AppError("Max teams must be at least 2", 400, "VALIDATION_ERROR");
  }

  const entryFee = Number(body.entryFee || 0);
  if (!Number.isInteger(entryFee) || entryFee < 0) {
    throw new AppError("Entry fee must be a whole number (0 = free)", 400, "VALIDATION_ERROR");
  }

  return app.prisma.tournament.create({
    data: {
      name,
      location,
      format,
      startDate,
      registrationOpensAt,
      registrationDeadline,
      maxTeams,
      entryFee,
      description: typeof body.description === "string" && body.description.trim() ? body.description.trim() : null,
      venue: typeof body.venue === "string" && body.venue.trim() ? body.venue.trim() : null,
      organizerId: user.id,
    },
  });
};