import type { FastifyInstance } from "fastify";

export const getAllGames = async (app: FastifyInstance) =>
  app.prisma.game.findMany({ orderBy: { startsAt: "asc" } });
