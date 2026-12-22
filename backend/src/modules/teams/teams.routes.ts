import type { FastifyInstance } from "fastify";
import {
  addMemberController,
  createTeamController,
  getMyTeamsController,
  joinTeamController,
  listTeamsController,
} from "./teams.controller.js";

const teamsRoutes = async (app: FastifyInstance) => {
  app.get("/", (req, reply) => listTeamsController(app, req, reply));
  app.get("/mine", (req, reply) => getMyTeamsController(app, req, reply));
  app.post("/", (req, reply) => createTeamController(app, req, reply));
  app.post("/:id/join", (req, reply) => joinTeamController(app, req, reply));
  app.post("/:id/members", (req, reply) => addMemberController(app, req, reply));
};

export default teamsRoutes;