
import type { FastifyInstance } from "fastify";
import { getDemoUsersController } from "./demo-users.controller.js";

const demoUsersRoutes = async (app: FastifyInstance) => {

    // Get demo users
    app.get("/", async (request, reply) => {
        return getDemoUsersController(app, request, reply);
    });

};

export default demoUsersRoutes;
