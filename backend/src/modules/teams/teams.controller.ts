import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { getLoggedInUser } from "../../middlewares/jwt-auth.js";
import { AppError } from "../../utils/errors.js";
import { fail, ok } from "../../utils/response.js";
import { addMember, createTeam, getMyTeams, joinTeam, listTeams } from "./teams.service.js";

const handle = async (app: FastifyInstance, reply: FastifyReply, run: () => Promise<FastifyReply>) => {
  try {
    return await run();
  } catch (error) {
    if (error instanceof AppError) return reply.status(error.statusCode).send(fail(error.message, error.code));
    app.log.error(error);
    return reply.status(500).send(fail("Internal server error", "INTERNAL_SERVER_ERROR"));
  }
};

export const createTeamController = (app: FastifyInstance, req: FastifyRequest, reply: FastifyReply) =>
  handle(app, reply, async () => {
    const user = await getLoggedInUser(app, req);
    const body = (req.body ?? {}) as { name?: unknown; members?: unknown };
    return reply
      .status(201)
      .send(ok("Team created successfully", await createTeam(app, user, body.name, body.members)));
  });

export const getMyTeamsController = (app: FastifyInstance, req: FastifyRequest, reply: FastifyReply) =>
  handle(app, reply, async () => {
    const user = await getLoggedInUser(app, req);
    return reply.status(200).send(ok("Teams fetched successfully", await getMyTeams(app, user)));
  });

export const listTeamsController = (app: FastifyInstance, req: FastifyRequest, reply: FastifyReply) =>
  handle(app, reply, async () => {
    const user = await getLoggedInUser(app, req);
    return reply.status(200).send(ok("Teams fetched successfully", await listTeams(app, user)));
  });

export const joinTeamController = (app: FastifyInstance, req: FastifyRequest, reply: FastifyReply) =>
  handle(app, reply, async () => {
    const user = await getLoggedInUser(app, req);
    const { id } = req.params as { id: string };
    return reply.status(201).send(ok("You joined the team", await joinTeam(app, user, id)));
  });

export const addMemberController = (app: FastifyInstance, req: FastifyRequest, reply: FastifyReply) =>
  handle(app, reply, async () => {
    const user = await getLoggedInUser(app, req);
    const { id } = req.params as { id: string };
    const body = (req.body ?? {}) as { identifier?: unknown };
    return reply.status(201).send(ok("Player added successfully", await addMember(app, user, id, body.identifier)));
  });