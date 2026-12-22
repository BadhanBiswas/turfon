import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { getLoggedInUser } from "../../middlewares/jwt-auth.js";
import { AppError } from "../../utils/errors.js";
import { fail, ok } from "../../utils/response.js";
import { generateFixtures, generateNextRound, getFixtures, updateMatch } from "./fixtures.service.js";

type Params = { id: string; matchId: string };

const handle = async (app: FastifyInstance, reply: FastifyReply, run: () => Promise<FastifyReply>) => {
  try {
    return await run();
  } catch (error) {
    if (error instanceof AppError) return reply.status(error.statusCode).send(fail(error.message, error.code));
    app.log.error(error);
    return reply.status(500).send(fail("Internal server error", "INTERNAL_SERVER_ERROR"));
  }
};

const fixturesRoutes = async (app: FastifyInstance) => {
  const params = (req: FastifyRequest) => req.params as Params;

  app.get("/:id/fixtures", (req, reply) =>
    handle(app, reply, async () => {
      const user = await getLoggedInUser(app, req).catch(() => null); // anyone can view
      return reply.send(ok("Fixtures fetched successfully", await getFixtures(app, params(req).id, user)));
    }),
  );

  app.post("/:id/fixtures", (req, reply) =>
    handle(app, reply, async () => {
      const user = await getLoggedInUser(app, req);
      return reply.status(201).send(ok("Fixtures generated", await generateFixtures(app, params(req).id, user)));
    }),
  );

  app.post("/:id/fixtures/next-round", (req, reply) =>
    handle(app, reply, async () => {
      const user = await getLoggedInUser(app, req);
      return reply.status(201).send(ok("Next round generated", await generateNextRound(app, params(req).id, user)));
    }),
  );

  app.patch("/:id/matches/:matchId", (req, reply) =>
    handle(app, reply, async () => {
      const user = await getLoggedInUser(app, req);
      const { id, matchId } = params(req);
      const data = await updateMatch(app, id, matchId, user, (req.body ?? {}) as Record<string, unknown>);
      return reply.send(ok("Match updated", data));
    }),
  );
};

export default fixturesRoutes;