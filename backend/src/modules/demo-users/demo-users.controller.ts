import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { getAllDemoUsers } from "./demo-users.service.js";
import { fail, ok } from "../../utils/response.js";

export const getDemoUsersController = async (app: FastifyInstance, _req: FastifyRequest, reply: FastifyReply) => {
  try {
    return reply.status(200).send(ok("Demo users fetched successfully", await getAllDemoUsers(app)));
  } catch (error) {
    app.log.error(error);
    return reply.status(500).send(fail("Internal server error", "INTERNAL_SERVER_ERROR"));
  }
};
