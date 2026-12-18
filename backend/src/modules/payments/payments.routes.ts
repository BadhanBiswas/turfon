import type { FastifyPluginAsync } from "fastify";
import {
  getPaymentByIdController,
  initiatePaymentController,
  listPaymentsController,
  verifyPaymentController,
} from "./payments.controller.js";

const initiateSchema = {
  body: {
    type: "object",
    required: ["bookingId", "method"],
    properties: {
      bookingId: { type: "string", minLength: 1 },
      method: { type: "string", enum: ["BKASH", "NAGAD", "CARD"] },
    },
  },
};

const verifySchema = {
  body: {
    type: "object",
    required: ["transactionId", "outcome", "signature"],
    properties: {
      transactionId: { type: "string", minLength: 1 },
      outcome: { type: "string", enum: ["SUCCESS", "FAILED", "CANCELLED"] },
      signature: { type: "string", minLength: 1 },
    },
  },
};

const paymentsRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", (request, reply) =>
    listPaymentsController(app, request as never, reply)
  );
  app.get("/:id", (request, reply) =>
    getPaymentByIdController(app, request as never, reply)
  );
  app.post("/initiate", { schema: initiateSchema }, (request, reply) =>
    initiatePaymentController(app, request as never, reply)
  );
  app.post("/verify", { schema: verifySchema }, (request, reply) =>
    verifyPaymentController(app, request as never, reply)
  );
};

export default paymentsRoutes;