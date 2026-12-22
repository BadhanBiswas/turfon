import type { FastifyInstance } from "fastify";
import { randomBytes } from "node:crypto";
import type { ActingUser } from "../../middlewares/demo-auth.js";
import { AppError } from "../../utils/errors.js";

export const MAX_TEAM_SIZE = 20; // including the captain

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "team";

// Accepts a list or text separated by new lines / commas; removes blanks and duplicates.
const parseIdentifiers = (input: unknown): string[] => {
  const raw = Array.isArray(input) ? input : typeof input === "string" ? input.split(/[\n,]+/) : [];
  return [...new Set(raw.map((v) => String(v).trim().toLowerCase()).filter(Boolean))];
};

// Rule: a tournament organizer cannot create or join a team.
const assertNotOrganizer = async (app: FastifyInstance, userId: string, message: string) => {
  const hosted = await app.prisma.tournament.count({ where: { organizerId: userId } });
  if (hosted > 0) throw new AppError(message, 409, "ORGANIZER_CANNOT_HAVE_TEAM");
};

// Rule: a player (captain or member) can be in only one team.
const assertNotInAnyTeam = async (app: FastifyInstance, userId: string, message: string) => {
  const teams = await app.prisma.teamMember.count({ where: { userId } });
  if (teams > 0) throw new AppError(message, 409, "ALREADY_IN_A_TEAM");
};

// ---------- Create a team (the creator becomes the only CAPTAIN) ----------

export const createTeam = async (
  app: FastifyInstance,
  user: ActingUser,
  nameInput: unknown,
  membersInput?: unknown,
) => {
  const name = typeof nameInput === "string" ? nameInput.trim() : "";
  if (name.length < 2 || name.length > 50) {
    throw new AppError("Team name must be 2 to 50 characters", 400, "VALIDATION_ERROR");
  }

  await assertNotOrganizer(app, user.id, "Tournament organizers cannot create a team");
  await assertNotInAnyTeam(app, user.id, "You are already in a team. A player can only be in one team");

  const identifiers = parseIdentifiers(membersInput);
  if (identifiers.length + 1 > MAX_TEAM_SIZE) {
    throw new AppError(
      `A team can have at most ${MAX_TEAM_SIZE} players including the captain`,
      400,
      "TEAM_TOO_LARGE",
    );
  }

  // Find every listed player by email or phone.
  const found = identifiers.length
    ? await app.prisma.user.findMany({
        where: { OR: [{ email: { in: identifiers } }, { phone: { in: identifiers } }] },
        select: { id: true, name: true, email: true, phone: true },
      })
    : [];

  const matched = new Map<string, (typeof found)[number]>();
  const unknown: string[] = [];
  for (const id of identifiers) {
    const u = found.find((x) => x.email.toLowerCase() === id || x.phone === id);
    if (!u) unknown.push(id);
    else if (u.id !== user.id) matched.set(u.id, u); // the captain is added automatically
  }
  if (unknown.length) {
    throw new AppError(`No account found for: ${unknown.join(", ")}`, 404, "USER_NOT_FOUND");
  }

  const memberIds = [...matched.keys()];
  if (memberIds.length) {
    const busy = await app.prisma.teamMember.findMany({
      where: { userId: { in: memberIds } },
      select: { userId: true },
    });
    if (busy.length) {
      const names = busy.map((b) => matched.get(b.userId)?.email ?? b.userId);
      throw new AppError(`Already in another team: ${names.join(", ")}`, 409, "ALREADY_IN_A_TEAM");
    }

    const organizers = await app.prisma.tournament.findMany({
      where: { organizerId: { in: memberIds } },
      select: { organizerId: true },
      distinct: ["organizerId"],
    });
    if (organizers.length) {
      const names = organizers.map((o) => matched.get(o.organizerId ?? "")?.email ?? "unknown");
      throw new AppError(
        `Tournament organizers cannot join a team: ${names.join(", ")}`,
        409,
        "ORGANIZER_CANNOT_HAVE_TEAM",
      );
    }
  }

  const slug = `${slugify(name)}-${randomBytes(3).toString("hex")}`;
  const team = await app.prisma.team.create({
    data: {
      name,
      slug,
      members: {
        create: [
          { userId: user.id, role: "CAPTAIN" as const },
          ...memberIds.map((userId) => ({ userId, role: "MEMBER" as const })),
        ],
      },
    },
  });
  return { id: team.id, name: team.name, players: memberIds.length + 1 };
};

// ---------- My teams ----------

export const getMyTeams = async (app: FastifyInstance, user: ActingUser) => {
  const rows = await app.prisma.teamMember.findMany({
    where: { userId: user.id },
    orderBy: { joinedAt: "desc" },
    include: {
      team: {
        include: {
          members: {
            orderBy: { joinedAt: "asc" },
            include: { user: { select: { name: true, email: true } } },
          },
        },
      },
    },
  });
  return rows.map((m) => ({
    id: m.team.id,
    name: m.team.name,
    myRole: m.role,
    members: m.team.members.map((x) => ({
      userId: x.userId,
      name: x.user.name,
      email: x.user.email,
      role: x.role,
    })),
  }));
};

// ---------- All teams (for the Join page) ----------

export const listTeams = async (app: FastifyInstance, user: ActingUser) => {
  const teams = await app.prisma.team.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      members: { include: { user: { select: { name: true } } } },
    },
  });

  const mine = new Set(
    (await app.prisma.teamMember.findMany({ where: { userId: user.id }, select: { teamId: true } })).map(
      (m) => m.teamId,
    ),
  );

  return teams.map((t) => {
    const captain = t.members.find((m) => m.role === "CAPTAIN");
    return {
      id: t.id,
      name: t.name,
      captain: captain?.user.name ?? "Unknown",
      players: t.members.length,
      isFull: t.members.length >= MAX_TEAM_SIZE,
      joined: mine.has(t.id),
    };
  });
};

// ---------- A player joins a team by himself (as a MEMBER) ----------

export const joinTeam = async (app: FastifyInstance, user: ActingUser, teamId: string) => {
  const team = await app.prisma.team.findUnique({ where: { id: teamId } });
  if (!team) throw new AppError("Team not found", 404, "TEAM_NOT_FOUND");

  await assertNotOrganizer(app, user.id, "Tournament organizers cannot join a team");
  await assertNotInAnyTeam(app, user.id, "You are already in a team. A player can only be in one team");

  const size = await app.prisma.teamMember.count({ where: { teamId } });
  if (size >= MAX_TEAM_SIZE) throw new AppError("This team is full", 409, "TEAM_FULL");

  await app.prisma.teamMember.create({ data: { teamId, userId: user.id, role: "MEMBER" } });
  return { id: team.id, name: team.name };
};

// ---------- The captain adds a player later (by email or phone) ----------

export const addMember = async (app: FastifyInstance, user: ActingUser, teamId: string, identifierInput: unknown) => {
  const me = await app.prisma.teamMember.findUnique({ where: { teamId_userId: { teamId, userId: user.id } } });
  if (!me || me.role !== "CAPTAIN") {
    throw new AppError("Only the team captain can add players", 403, "NOT_TEAM_CAPTAIN");
  }

  const size = await app.prisma.teamMember.count({ where: { teamId } });
  if (size >= MAX_TEAM_SIZE) {
    throw new AppError(`A team can have at most ${MAX_TEAM_SIZE} players`, 400, "TEAM_TOO_LARGE");
  }

  const identifier = typeof identifierInput === "string" ? identifierInput.trim() : "";
  if (!identifier) throw new AppError("Enter the player's email or phone", 400, "VALIDATION_ERROR");

  const target = await app.prisma.user.findFirst({
    where: { OR: [{ email: identifier.toLowerCase() }, { phone: identifier }] },
  });
  if (!target) throw new AppError("No account found with that email or phone", 404, "USER_NOT_FOUND");

  const existing = await app.prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId: target.id } },
  });
  if (existing) throw new AppError("This player is already in the team", 409, "ALREADY_MEMBER");

  await assertNotOrganizer(app, target.id, "This user is a tournament organizer and cannot join a team");
  await assertNotInAnyTeam(app, target.id, "This player is already in another team");

  await app.prisma.teamMember.create({ data: { teamId, userId: target.id, role: "MEMBER" } });
  return { userId: target.id, name: target.name };
};