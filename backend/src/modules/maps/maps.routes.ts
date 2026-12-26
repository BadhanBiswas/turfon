import type { FastifyPluginAsync } from "fastify";
import {
  geocodeTurfController,
  getDirectionsController,
  listTurfLocationsController,
} from "./maps.controller.js";

const directionsSchema = {
  querystring: {
    type: "object",
    required: ["turfId", "origin"],
    properties: {
      turfId: { type: "string", minLength: 1 },
      origin: { type: "string", minLength: 1 },
      mode: { type: "string", enum: ["driving", "walking", "cycling"] },
    },
  },
};

const mapsRoutes: FastifyPluginAsync = async (app) => {
  app.get("/turfs", (request, reply) =>
    listTurfLocationsController(app, request as never, reply)
  );
  app.get("/directions", { schema: directionsSchema }, (request, reply) =>
    getDirectionsController(app, request as never, reply)
  );
  app.post("/turfs/:id/geocode", (request, reply) =>
    geocodeTurfController(app, request as never, reply)
  );
};

export default mapsRoutes;