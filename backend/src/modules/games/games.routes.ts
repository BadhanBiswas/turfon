import type { FastifyInstance } from "fastify";
import { getGamesController } from "./games.controller.js";

const gamesRoutes = async (app: FastifyInstance) => {
  app.get("/", (req, reply) => getGamesController(app, req, reply));
};

export default gamesRoutes;
