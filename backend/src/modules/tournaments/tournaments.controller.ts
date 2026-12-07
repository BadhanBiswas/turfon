import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { getAllTournaments, getTournamentById, type TournamentFilters } from "./tournaments.service.js";
import { fail, ok } from "../../utils/response.js";

export const getTournamentsController = async (app: FastifyInstance, req: FastifyRequest, reply: FastifyReply) => {
  try {
    const filters = req.query as TournamentFilters;
    return reply.status(200).send(ok("Tournaments fetched successfully", await getAllTournaments(app, filters)));
  } catch (error) {
    app.log.error(error);
    return reply.status(500).send(fail("Internal server error", "INTERNAL_SERVER_ERROR"));
  }
};

export const getTournamentController = async (app: FastifyInstance, req: FastifyRequest, reply: FastifyReply) => {
  try {
    const tournament = await getTournamentById(app, (req.params as { id: string }).id);
    if (!tournament) return reply.status(404).send(fail("Tournament not found", "TOURNAMENT_NOT_FOUND"));
    return reply.status(200).send(ok("Tournament fetched successfully", tournament));
  } catch (error) {
    app.log.error(error);
    return reply.status(500).send(fail("Internal server error", "INTERNAL_SERVER_ERROR"));
  }
};
