import type { FastifyInstance } from "fastify";
import type { RegistrationStatus } from "@prisma/client";
import type { ActingUser } from "../../middlewares/demo-auth.js";
import { AppError } from "../../utils/errors.js";

const STATUSES: RegistrationStatus[] = ["PENDING", "APPROVED", "REJECTED"];

const getTournamentOrThrow = async (app: FastifyInstance, id: string) => {
  const t = await app.prisma.tournament.findUnique({ where: { id } });
  if (!t) throw new AppError("Tournament not found", 404, "TOURNAMENT_NOT_FOUND");
  return t;
};

const assertCanManage = (t: { organizerId: string | null }, user: ActingUser) => {
  if (!user.isAdmin && t.organizerId !== user.id) {
    throw new AppError("Only the tournament organizer can do this", 403, "FORBIDDEN");
  }
};

const approvedCount = (app: FastifyInstance, tournamentId: string) =>
  app.prisma.tournamentRegistration.count({ where: { tournamentId, status: "APPROVED" } });

// Teams the user captains, each with its registration (if any) for this tournament.
export const getMyTeams = async (app: FastifyInstance, tournamentId: string, user: ActingUser) => {
  await getTournamentOrThrow(app, tournamentId);
  const memberships = await app.prisma.teamMember.findMany({
    where: { userId: user.id, role: "CAPTAIN" },
    include: { team: { include: { registrations: { where: { tournamentId } } } } },
  });
  return memberships.map((m) => {
    const r = m.team.registrations[0];
    return {
      id: m.team.id,
      name: m.team.name,
      registration: r ? { id: r.id, status: r.status, note: r.note } : null,
    };
  });
};

export const registerTeam = async (app: FastifyInstance, tournamentId: string, user: ActingUser, teamId: unknown) => {
  if (typeof teamId !== "string" || !teamId) throw new AppError("teamId is required", 400, "VALIDATION_ERROR");
  const t = await getTournamentOrThrow(app, tournamentId);

  const now = new Date();
  if (now < t.registrationOpensAt) throw new AppError("Registration has not opened yet", 400, "REGISTRATION_NOT_OPEN");
  if (now > t.registrationDeadline) throw new AppError("Registration is closed", 400, "REGISTRATION_CLOSED");

  const member = await app.prisma.teamMember.findUnique({ where: { teamId_userId: { teamId, userId: user.id } } });
  if (!member || member.role !== "CAPTAIN") {
    throw new AppError("Only the team captain can register a team", 403, "NOT_TEAM_CAPTAIN");
  }
  if ((await approvedCount(app, tournamentId)) >= t.maxTeams) {
    throw new AppError("This tournament is full", 409, "TOURNAMENT_FULL");
  }

  const existing = await app.prisma.tournamentRegistration.findUnique({
    where: { tournamentId_teamId: { tournamentId, teamId } },
  });
  if (existing && existing.status !== "REJECTED") {
    throw new AppError("This team is already registered", 409, "ALREADY_REGISTERED");
  }

  try {
    // A rejected team may re-apply: the same row goes back to PENDING.
    if (existing) {
      return await app.prisma.tournamentRegistration.update({
        where: { id: existing.id },
        data: { status: "PENDING", note: null, decidedAt: null, registeredById: user.id },
      });
    }
    return await app.prisma.tournamentRegistration.create({
      data: { tournamentId, teamId, registeredById: user.id },
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new AppError("This team is already registered", 409, "ALREADY_REGISTERED");
    }
    throw error;
  }
};

export const listRegistrations = async (app: FastifyInstance, tournamentId: string, user: ActingUser, status?: string) => {
  const t = await getTournamentOrThrow(app, tournamentId);
  assertCanManage(t, user);
  const filter = STATUSES.find((s) => s === status);

  const registrations = await app.prisma.tournamentRegistration.findMany({
    where: { tournamentId, ...(filter ? { status: filter } : {}) },
    include: { team: { select: { id: true, name: true } }, registeredBy: { select: { name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
  return { maxTeams: t.maxTeams, approvedCount: await approvedCount(app, tournamentId), registrations };
};

export const decideRegistration = async (
  app: FastifyInstance,
  tournamentId: string,
  registrationId: string,
  user: ActingUser,
  body: { status?: unknown; note?: unknown },
) => {
  if (body.status !== "APPROVED" && body.status !== "REJECTED") {
    throw new AppError("status must be APPROVED or REJECTED", 400, "VALIDATION_ERROR");
  }
  const note = typeof body.note === "string" && body.note.trim() ? body.note.trim().slice(0, 300) : null;

  const t = await getTournamentOrThrow(app, tournamentId);
  assertCanManage(t, user);

  const reg = await app.prisma.tournamentRegistration.findFirst({ where: { id: registrationId, tournamentId } });
  if (!reg) throw new AppError("Registration not found", 404, "REGISTRATION_NOT_FOUND");

  if (body.status === "APPROVED" && reg.status !== "APPROVED" && (await approvedCount(app, tournamentId)) >= t.maxTeams) {
    throw new AppError("Tournament is full, cannot approve more teams", 409, "TOURNAMENT_FULL");
  }

  return app.prisma.tournamentRegistration.update({
    where: { id: reg.id },
    data: { status: body.status, note, decidedAt: new Date() },
  });
};
