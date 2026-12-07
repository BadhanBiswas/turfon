import type { FastifyPluginAsync } from "fastify";
import {
  availabilityController,
  createBookingController,
  listBookingsController,
} from "./bookings.controller.js";

const createBookingSchema = {
  body: {
    type: "object",
    required: ["turfId", "bookerName", "contactPhone", "date", "startTime", "endTime"],
    properties: {
      turfId: { type: "string", minLength: 1 },
      bookerName: { type: "string", minLength: 1 },
      contactPhone: { type: "string", minLength: 5 },
      date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
      startTime: { type: "string", pattern: "^\\d{2}:\\d{2}$" },
      endTime: { type: "string", pattern: "^\\d{2}:\\d{2}$" },
      matchType: { type: "string" },
    },
  },
};

const bookingsRoutes: FastifyPluginAsync = async (app) => {
  app.get("/availability", (request, reply) =>
    availabilityController(app, request as never, reply)
  );
  app.get("/", (request, reply) =>
    listBookingsController(app, request as never, reply)
  );
  app.post("/", { schema: createBookingSchema }, (request, reply) =>
    createBookingController(app, request as never, reply)
  );
};

export default bookingsRoutes;