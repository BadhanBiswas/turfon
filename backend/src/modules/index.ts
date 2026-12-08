import type { FastifyInstance } from "fastify";
import gamesRoutes from "./games/games.routes.js";
import demoUsersRoutes from "./demo-users/demo-users.routes.js";
import tournamentsRoutes from "./tournaments/tournaments.routes.js";
import registrationsRoutes from "./registrations/registrations.routes.js";

const registerModules = async (app: FastifyInstance) => {
  await app.register(gamesRoutes, { prefix: "/api/v1/games" });
  await app.register(demoUsersRoutes, { prefix: "/api/v1/demo-users" });
  await app.register(tournamentsRoutes, { prefix: "/api/v1/tournaments" });
  await app.register(registrationsRoutes, { prefix: "/api/v1/tournaments" });
};

export default registerModules;
