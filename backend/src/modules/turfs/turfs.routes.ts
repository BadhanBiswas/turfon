import type { FastifyPluginAsync } from "fastify";
import {
  createTurfController,
  getTurfByIdController,
  listTurfsController,
} from "./turfs.controller.js";

const createTurfSchema = {
  body: {
    type: "object",
    required: ["name", "location", "sport", "pricePerHour"],
    properties: {
      name: { type: "string", minLength: 1 },
      location: { type: "string", minLength: 1 },
      sport: { type: "string", minLength: 1 },
      surface: { type: "string" },
      fieldSize: { type: "string" },
      pricePerHour: { type: "number", minimum: 1 },
      hasFloodlights: { type: "boolean" },
      hasLocker: { type: "boolean" },
      hasParking: { type: "boolean" },
      imageUrl: { type: "string" },
      images: {
        type: "array",
        items: { type: "string" },
        maxItems: 8,
      },
    },
  },
};

const turfsRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", (request, reply) => listTurfsController(app, request as never, reply));
  app.get("/:id", (request, reply) => getTurfByIdController(app, request as never, reply));
  app.post(
    "/",
    { schema: createTurfSchema, bodyLimit: 10 * 1024 * 1024 },
    (request, reply) => createTurfController(app, request as never, reply)
  );
};

export default turfsRoutes;