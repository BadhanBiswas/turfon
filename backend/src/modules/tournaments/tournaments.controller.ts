import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  createTournament,
  getAllTournaments,
  getTournamentById,
  type TournamentFilters,
} from "./tournaments.service.js";
import { getLoggedInUser as getActingUser } from "../../middlewares/jwt-auth.js";
import { AppError } from "../../utils/errors.js";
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

export const createTournamentController = async (app: FastifyInstance, req: FastifyRequest, reply: FastifyReply) => {
  try {
    const user = await getActingUser(app, req);
    const data = await createTournament(app, user, (req.body ?? {}) as Record<string, unknown>);
    return reply.status(201).send(ok("Tournament created successfully", data));
  } catch (error) {
    if (error instanceof AppError) return reply.status(error.statusCode).send(fail(error.message, error.code));
    app.log.error(error);
    return reply.status(500).send(fail("Internal server error", "INTERNAL_SERVER_ERROR"));
  }
};