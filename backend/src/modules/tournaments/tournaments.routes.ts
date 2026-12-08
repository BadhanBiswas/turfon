import type { FastifyInstance } from "fastify";
import { getTournamentController, getTournamentsController } from "./tournaments.controller.js";

const tournamentsRoutes = async (app: FastifyInstance) => {
  app.get("/", (req, reply) => getTournamentsController(app, req, reply));
  app.get("/:id", (req, reply) => getTournamentController(app, req, reply));
};

export default tournamentsRoutes;
