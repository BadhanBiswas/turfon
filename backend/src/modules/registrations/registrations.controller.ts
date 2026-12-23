import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { getLoggedInUser as getActingUser } from "../../middlewares/jwt-auth.js";
import { AppError } from "../../utils/errors.js";
import { fail, ok } from "../../utils/response.js";
import { decideRegistration, getMyTeams, listRegistrations, registerTeam } from "./registrations.service.js";

type Req = FastifyRequest<{
  Params: { id: string; registrationId?: string };
  Querystring: { status?: string };
  Body: { teamId?: unknown; status?: unknown; note?: unknown } | undefined;
}>;

const handle = async (app: FastifyInstance, reply: FastifyReply, run: () => Promise<FastifyReply>) => {
  try {
    return await run();
  } catch (error) {
    if (error instanceof AppError) return reply.status(error.statusCode).send(fail(error.message, error.code));
    app.log.error(error);
    return reply.status(500).send(fail("Internal server error", "INTERNAL_SERVER_ERROR"));
  }
};

export const getMyTeamsController = (app: FastifyInstance, req: Req, reply: FastifyReply) =>
  handle(app, reply, async () => {
    const user = await getActingUser(app, req);
    return reply.status(200).send(ok("Teams fetched successfully", await getMyTeams(app, req.params.id, user)));
  });

export const registerTeamController = (app: FastifyInstance, req: Req, reply: FastifyReply) =>
  handle(app, reply, async () => {
    const user = await getActingUser(app, req);
    const data = await registerTeam(app, req.params.id, user, req.body?.teamId);
    return reply.status(201).send(ok("Registration submitted and awaiting approval", data));
  });

export const listRegistrationsController = (app: FastifyInstance, req: Req, reply: FastifyReply) =>
  handle(app, reply, async () => {
    const user = await getActingUser(app, req);
    const data = await listRegistrations(app, req.params.id, user, req.query.status);
    return reply.status(200).send(ok("Registrations fetched successfully", data));
  });

export const decideRegistrationController = (app: FastifyInstance, req: Req, reply: FastifyReply) =>
  handle(app, reply, async () => {
    const user = await getActingUser(app, req);
    const data = await decideRegistration(app, req.params.id, req.params.registrationId ?? "", user, req.body ?? {});
    return reply.status(200).send(ok("Registration updated successfully", data));
  });
