import type { FastifyInstance } from "fastify";
import type { ActingUser } from "../../middlewares/demo-auth.js";
import { AppError } from "../../utils/errors.js";
import {
  calculateStandings,
  generateLeague,
  knockoutProgress,
  pairKnockoutRound,
  roundLabel,
} from "./fixtures.logic.js";

type MatchInput = { scheduledAt?: unknown; venue?: unknown; homeScore?: unknown; awayScore?: unknown };

const getTournamentOrThrow = async (app: FastifyInstance, id: string) => {
  const t = await app.prisma.tournament.findUnique({ where: { id } });
  if (!t) throw new AppError("Tournament not found", 404, "TOURNAMENT_NOT_FOUND");
  return t;
};

const canManage = (t: { organizerId: string | null }, user: ActingUser | null) =>
  !!user && (user.isAdmin || t.organizerId === user.id);

const assertCanManage = (t: { organizerId: string | null }, user: ActingUser) => {
  if (!canManage(t, user)) throw new AppError("Only the tournament organizer can do this", 403, "FORBIDDEN");
};

const approvedTeams = async (app: FastifyInstance, tournamentId: string) => {
  const rows = await app.prisma.tournamentRegistration.findMany({
    where: { tournamentId, status: "APPROVED" },
    include: { team: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });
  return rows.map((r) => r.team);
};

// True when the approved teams changed after the fixtures were generated.
const teamsChangedSince = (
  format: string,
  approvedIds: string[],
  matches: { round: number; homeTeamId: string; awayTeamId: string }[],
) => {
  if (matches.length === 0) return false;
  const knockout = format === "KNOCKOUT";
  const scope = knockout ? matches.filter((m) => m.round === 1) : matches;
  const playing = new Set(scope.flatMap((m) => [m.homeTeamId, m.awayTeamId]));
  const approved = new Set(approvedIds);
  const extra = [...playing].filter((id) => !approved.has(id)).length;
  const missing = approvedIds.filter((id) => !playing.has(id)).length;
  const allowedMissing = knockout && approvedIds.length % 2 === 1 ? 1 : 0;
  return extra > 0 || missing > allowedMissing;
};

// Everyone can view. `canManage` tells the page whether to show the organizer controls.
export const getFixtures = async (app: FastifyInstance, tournamentId: string, user: ActingUser | null) => {
  const t = await getTournamentOrThrow(app, tournamentId);
  const teams = await approvedTeams(app, tournamentId);
  const matches = await app.prisma.match.findMany({
    where: { tournamentId },
    include: { homeTeam: { select: { id: true, name: true } }, awayTeam: { select: { id: true, name: true } } },
    orderBy: [{ round: "asc" }, { createdAt: "asc" }],
  });

  const ids = teams.map((team) => team.id);
  const names = new Map(teams.map((team) => [team.id, team.name]));

  const results = matches.flatMap((m) =>
    m.homeScore === null || m.awayScore === null
      ? []
      : [{ homeTeamId: m.homeTeamId, awayTeamId: m.awayTeamId, homeScore: m.homeScore, awayScore: m.awayScore }],
  );
  const standings = calculateStandings(ids, results).map((row) => ({
    ...row,
    name: names.get(row.teamId) ?? "",
  }));

  const teamsChanged = teamsChangedSince(t.format, ids, matches);

  let knockout = null;
  if (t.format === "KNOCKOUT" && matches.length > 0) {
    const progress = knockoutProgress(ids, matches);
    const last = progress.rounds[progress.rounds.length - 1];
    const finished = last.complete && progress.alive.length === 1;
    knockout = {
      rounds: progress.rounds.map((r) => ({
        round: r.round,
        label: roundLabel(r.teams.length),
        byes: r.byes.map((id) => names.get(id) ?? ""),
      })),
      champion: finished ? { id: progress.alive[0], name: names.get(progress.alive[0]) ?? "" } : null,
      canGenerateNext: last.complete && progress.alive.length > 1 && !teamsChanged,
      waitingForRound: last.complete ? null : last.round,
    };
  }

  return {
    tournamentName: t.name,
    format: t.format,
    canManage: canManage(t, user),
    approvedTeams: teams.length,
    teamsChanged,
    matches,
    standings,
    knockout,
  };
};

// League / round robin: all matches at once. Knockout: the first round only.
export const generateFixtures = async (app: FastifyInstance, tournamentId: string, user: ActingUser) => {
  const t = await getTournamentOrThrow(app, tournamentId);
  assertCanManage(t, user);

  const teams = await approvedTeams(app, tournamentId);
  if (teams.length < 2) throw new AppError("At least 2 approved teams are needed", 400, "NOT_ENOUGH_TEAMS");

  const played = await app.prisma.match.count({ where: { tournamentId, homeScore: { not: null } } });
  if (played > 0) throw new AppError("Results already exist, cannot regenerate", 409, "ALREADY_STARTED");

  const ids = teams.map((team) => team.id);
  let pairings: ReturnType<typeof generateLeague>;
  if (t.format === "LEAGUE" || t.format === "ROUND_ROBIN") {
    pairings = generateLeague(ids);
  } else if (t.format === "KNOCKOUT") {
    pairings = pairKnockoutRound(ids, 1).pairings;
  } else {
    throw new AppError("Fixtures for this format are not supported yet", 400, "FORMAT_NOT_SUPPORTED");
  }

  await app.prisma.$transaction([
    app.prisma.match.deleteMany({ where: { tournamentId } }),
    app.prisma.match.createMany({ data: pairings.map((p) => ({ ...p, tournamentId, venue: t.venue })) }),
  ]);
  return { created: pairings.length };
};

// Knockout only: pair the winners of the last round.
export const generateNextRound = async (app: FastifyInstance, tournamentId: string, user: ActingUser) => {
  const t = await getTournamentOrThrow(app, tournamentId);
  assertCanManage(t, user);
  if (t.format !== "KNOCKOUT") throw new AppError("Only knockout tournaments have rounds", 400, "FORMAT_NOT_SUPPORTED");

  const teams = await approvedTeams(app, tournamentId);
  const ids = teams.map((team) => team.id);
  const matches = await app.prisma.match.findMany({ where: { tournamentId }, orderBy: { round: "asc" } });
  if (matches.length === 0) throw new AppError("Generate the first round first", 400, "NO_FIXTURES");

  if (teamsChangedSince(t.format, ids, matches)) {
    throw new AppError("The approved teams changed after the fixtures were created", 409, "TEAMS_CHANGED");
  }

  const progress = knockoutProgress(ids, matches);
  const last = progress.rounds[progress.rounds.length - 1];
  if (!last.complete) {
    throw new AppError(`Enter the scores of every match in round ${last.round} first`, 409, "ROUND_NOT_FINISHED");
  }
  if (progress.alive.length <= 1) throw new AppError("The tournament is finished", 409, "TOURNAMENT_FINISHED");

  const nextRound = last.round + 1;
  const { pairings } = pairKnockoutRound(progress.alive, nextRound);
  await app.prisma.match.createMany({ data: pairings.map((p) => ({ ...p, tournamentId, venue: t.venue })) });
  return { created: pairings.length, round: nextRound };
};

export const updateMatch = async (
  app: FastifyInstance,
  tournamentId: string,
  matchId: string,
  user: ActingUser,
  body: MatchInput,
) => {
  const t = await getTournamentOrThrow(app, tournamentId);
  assertCanManage(t, user);
  const match = await app.prisma.match.findFirst({ where: { id: matchId, tournamentId } });
  if (!match) throw new AppError("Match not found", 404, "MATCH_NOT_FOUND");

  const data: { scheduledAt?: Date | null; venue?: string | null; homeScore?: number | null; awayScore?: number | null } = {};

  if (body.scheduledAt !== undefined) {
    const date = body.scheduledAt ? new Date(String(body.scheduledAt)) : null;
    if (date && Number.isNaN(date.getTime())) throw new AppError("Invalid date", 400, "VALIDATION_ERROR");
    data.scheduledAt = date;
  }
  if (body.venue !== undefined) {
    data.venue = typeof body.venue === "string" ? body.venue.trim().slice(0, 100) || null : null;
  }
  if (body.homeScore !== undefined || body.awayScore !== undefined) {
    const valid = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 99;
    if (!valid(body.homeScore) || !valid(body.awayScore)) {
      throw new AppError("Both scores must be whole numbers from 0 to 99", 400, "VALIDATION_ERROR");
    }
    if (t.format === "KNOCKOUT") {
      if (body.homeScore === body.awayScore) {
        throw new AppError("A knockout match cannot end in a draw", 400, "DRAW_NOT_ALLOWED");
      }
      const later = await app.prisma.match.count({ where: { tournamentId, round: { gt: match.round } } });
      if (later > 0) throw new AppError("The next round already exists, so scores are locked", 409, "ROUND_LOCKED");
    }
    data.homeScore = body.homeScore;
    data.awayScore = body.awayScore;
  }

  return app.prisma.match.update({ where: { id: match.id }, data });
};