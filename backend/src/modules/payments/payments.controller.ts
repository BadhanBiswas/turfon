import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  getPaymentById,
  handleSslczFailOrCancel,
  handleSslczSuccess,
  initiateSslczPayment,
  listPayments,
  type InitiateSslczInput,
  type SslczCallbackPayload,
} from "./payments.service.js";

export const initiateSslczController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Body: InitiateSslczInput }>,
  reply: FastifyReply
) => {
  try {
    const result = await initiateSslczPayment(app, request.body);
    return reply.status(201).send({
      success: true,
      message: "SSLCommerz payment session initiated",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "SSLCZ_CREDENTIALS_MISSING") {
        return reply.status(500).send({
          success: false,
          message: "SSLCommerz store credentials are not configured in .env",
          error: { code: "SSLCZ_CREDENTIALS_MISSING" },
        });
      }
      if (error.message === "BOOKING_NOT_FOUND") {
        return reply.status(404).send({
          success: false,
          message: "Booking not found",
          error: { code: "BOOKING_NOT_FOUND" },
        });
      }
      if (error.message === "BOOKING_CANCELLED") {
        return reply.status(400).send({
          success: false,
          message: "Cannot pay for a cancelled booking",
          error: { code: "BOOKING_ALREADY_CANCELLED" },
        });
      }
      if (error.message === "ALREADY_PAID") {
        return reply.status(409).send({
          success: false,
          message: "This booking has already been paid",
          error: { code: "ALREADY_PAID" },
        });
      }
      if (error.message !== "INTERNAL_SERVER_ERROR") {
        app.log.error(error);
        return reply.status(502).send({
          success: false,
          message: error.message || "SSLCommerz gateway initialization failed",
          error: { code: "SSLCZ_GATEWAY_ERROR" },
        });
      }
    }
    app.log.error(error);
    return reply.status(500).send({
      success: false,
      message: "Internal server error",
      error: { code: "INTERNAL_SERVER_ERROR" },
    });
  }
};

export const sslczSuccessController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Body: SslczCallbackPayload }>,
  reply: FastifyReply
) => {
  try {
    const redirectUrl = await handleSslczSuccess(app, request.body || {});
    return reply.redirect(redirectUrl);
  } catch (error) {
    app.log.error(error);
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    return reply.redirect(`${frontendUrl}/payments?status=failed`);
  }
};

export const sslczFailController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Body: SslczCallbackPayload }>,
  reply: FastifyReply
) => {
  try {
    const redirectUrl = await handleSslczFailOrCancel(
      app,
      request.body?.tran_id,
      "FAILED"
    );
    return reply.redirect(redirectUrl);
  } catch (error) {
    app.log.error(error);
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    return reply.redirect(`${frontendUrl}/payments?status=failed`);
  }
};

export const sslczCancelController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Body: SslczCallbackPayload }>,
  reply: FastifyReply
) => {
  try {
    const redirectUrl = await handleSslczFailOrCancel(
      app,
      request.body?.tran_id,
      "CANCELLED"
    );
    return reply.redirect(redirectUrl);
  } catch (error) {
    app.log.error(error);
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    return reply.redirect(`${frontendUrl}/payments?status=cancelled`);
  }
};

export const sslczIpnController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Body: SslczCallbackPayload }>,
  reply: FastifyReply
) => {
  try {
    const payload = request.body || {};
    if (payload.status === "VALID" && payload.val_id) {
      await handleSslczSuccess(app, payload);
    } else if (payload.status === "FAILED") {
      await handleSslczFailOrCancel(app, payload.tran_id, "FAILED");
    } else if (payload.status === "CANCELLED") {
      await handleSslczFailOrCancel(app, payload.tran_id, "CANCELLED");
    }
    return reply.status(200).send({ success: true, message: "IPN processed" });
  } catch (error) {
    app.log.error(error);
    return reply.status(500).send({
      success: false,
      message: "IPN processing error",
      error: { code: "INTERNAL_SERVER_ERROR" },
    });
  }
};

export const listPaymentsController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Querystring: { bookingId?: string } }>,
  reply: FastifyReply
) => {
  try {
    const payments = await listPayments(app, request.query.bookingId);
    return reply.status(200).send({
      success: true,
      message: "Payments fetched successfully",
      data: payments,
    });
  } catch (error) {
    app.log.error(error);
    return reply.status(500).send({
      success: false,
      message: "Internal server error",
      error: { code: "INTERNAL_SERVER_ERROR" },
    });
  }
};

export const getPaymentByIdController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) => {
  try {
    const payment = await getPaymentById(app, request.params.id);
    if (!payment) {
      return reply.status(404).send({
        success: false,
        message: "Payment not found",
        error: { code: "PAYMENT_NOT_FOUND" },
      });
    }
    return reply.status(200).send({
      success: true,
      message: "Payment fetched successfully",
      data: payment,
    });
  } catch (error) {
    app.log.error(error);
    return reply.status(500).send({
      success: false,
      message: "Internal server error",
      error: { code: "INTERNAL_SERVER_ERROR" },
    });
  }
};