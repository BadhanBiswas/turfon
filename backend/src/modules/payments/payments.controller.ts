import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  getPaymentById,
  initiatePayment,
  listPayments,
  verifyPayment,
  type InitiatePaymentInput,
  type VerifyPaymentInput,
} from "./payments.service.js";

export const initiatePaymentController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Body: InitiatePaymentInput }>,
  reply: FastifyReply
) => {
  try {
    const payment = await initiatePayment(app, request.body);
    return reply.status(201).send({
      success: true,
      message: "Sandbox payment session initiated",
      data: payment,
    });
  } catch (error) {
    if (error instanceof Error) {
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
    }
    app.log.error(error);
    return reply.status(500).send({
      success: false,
      message: "Internal server error",
      error: { code: "INTERNAL_SERVER_ERROR" },
    });
  }
};

export const verifyPaymentController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Body: VerifyPaymentInput }>,
  reply: FastifyReply
) => {
  try {
    const payment = await verifyPayment(app, request.body);
    return reply.status(200).send({
      success: true,
      message: `Payment ${payment.status.toLowerCase()}`,
      data: payment,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "PAYMENT_NOT_FOUND") {
        return reply.status(404).send({
          success: false,
          message: "Payment transaction not found",
          error: { code: "PAYMENT_NOT_FOUND" },
        });
      }
      if (error.message === "ALREADY_PAID") {
        return reply.status(409).send({
          success: false,
          message: "Payment has already been verified",
          error: { code: "ALREADY_PAID" },
        });
      }
      if (error.message === "INVALID_PAYMENT_SIGNATURE") {
        return reply.status(403).send({
          success: false,
          message: "Payment signature verification failed",
          error: { code: "INVALID_PAYMENT_SIGNATURE" },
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