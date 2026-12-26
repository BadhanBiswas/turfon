import type { FastifyPluginAsync } from "fastify";
import {
  getPaymentByIdController,
  initiateSslczController,
  listPaymentsController,
  sslczCancelController,
  sslczFailController,
  sslczIpnController,
  sslczSuccessController,
} from "./payments.controller.js";

const initiateSchema = {
  body: {
    type: "object",
    required: ["bookingId"],
    properties: {
      bookingId: { type: "string", minLength: 1 },
      method: { type: "string", enum: ["BKASH", "NAGAD", "CARD"] },
    },
  },
};

const paymentsRoutes: FastifyPluginAsync = async (app) => {
  // Parse application/x-www-form-urlencoded callbacks sent by SSLCommerz
  app.addContentTypeParser(
    "application/x-www-form-urlencoded",
    { parseAs: "string" },
    (_req, body, done) => {
      const parsed = Object.fromEntries(new URLSearchParams(body as string));
      done(null, parsed);
    }
  );

  app.get("/", (request, reply) =>
    listPaymentsController(app, request as never, reply)
  );
  app.get("/:id", (request, reply) =>
    getPaymentByIdController(app, request as never, reply)
  );

  app.post("/sslcommerz/init", { schema: initiateSchema }, (request, reply) =>
    initiateSslczController(app, request as never, reply)
  );
  app.post("/sslcommerz/success", (request, reply) =>
    sslczSuccessController(app, request as never, reply)
  );
  app.post("/sslcommerz/fail", (request, reply) =>
    sslczFailController(app, request as never, reply)
  );
  app.post("/sslcommerz/cancel", (request, reply) =>
    sslczCancelController(app, request as never, reply)
  );
  app.post("/sslcommerz/ipn", (request, reply) =>
    sslczIpnController(app, request as never, reply)
  );
};

export default paymentsRoutes;