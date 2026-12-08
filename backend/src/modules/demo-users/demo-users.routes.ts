import type { FastifyInstance } from "fastify";
import { getDemoUsersController } from "./demo-users.controller.js";

const demoUsersRoutes = async (app: FastifyInstance) => {
  app.get("/", (req, reply) => getDemoUsersController(app, req, reply));
};

export default demoUsersRoutes;
