import type { FastifyInstance } from "fastify";
import {
  decideRegistrationController,
  getMyTeamsController,
  listRegistrationsController,
  registerTeamController,
} from "./registrations.controller.js";

// Registered under /api/v1/tournaments (see modules/index.ts).
const registrationsRoutes = async (app: FastifyInstance) => {
  app.get("/:id/my-teams", (req, reply) => getMyTeamsController(app, req as never, reply));
  app.post("/:id/register", (req, reply) => registerTeamController(app, req as never, reply));
  app.get("/:id/registrations", (req, reply) => listRegistrationsController(app, req as never, reply));
  app.patch("/:id/registrations/:registrationId", (req, reply) => decideRegistrationController(app, req as never, reply));
};

export default registrationsRoutes;
