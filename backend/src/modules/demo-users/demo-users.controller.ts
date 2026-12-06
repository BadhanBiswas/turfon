
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { getDemoUsers } from "./demo-users.service.js";

export const getDemoUsersController = async (
    app: FastifyInstance,
    request: FastifyRequest,
    reply: FastifyReply
) => {
    try {
        const users = await getDemoUsers(app);

        return reply.send(users);
    } catch (error) {
        app.log.error(error, "Error fetching demo users");

        return reply.status(500).send({
            error: "Failed to fetch demo users"
        });
    }
};
