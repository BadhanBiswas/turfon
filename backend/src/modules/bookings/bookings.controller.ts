import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { Prisma } from "@prisma/client";
import {
  createBooking,
  getAllBookings,
  getAvailability,
  type CreateBookingInput,
} from "./bookings.service.js";

export const availabilityController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Querystring: { turfId?: string; date?: string } }>,
  reply: FastifyReply
) => {
  try {
    const { turfId, date } = request.query;
    if (!turfId || !date) {
      return reply.status(400).send({
        success: false,
        message: "Query parameters 'turfId' and 'date' are required",
        error: { code: "BAD_REQUEST" },
      });
    }

    const result = await getAvailability(app, turfId, date);
    return reply.status(200).send({
      success: true,
      message: "Availability fetched successfully",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "TURF_NOT_FOUND") {
      return reply.status(404).send({
        success: false,
        message: "Turf not found",
        error: { code: "TURF_NOT_FOUND" },
      });
    }
    app.log.error(error);
    return reply.status(500).send({
      success: false,
      message: "Internal server error",
      error: { code: "INTERNAL_SERVER_ERROR" },
    });
  }
};

export const listBookingsController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Querystring: { turfId?: string; date?: string } }>,
  reply: FastifyReply
) => {
  try {
    const bookings = await getAllBookings(
      app,
      request.query.turfId,
      request.query.date
    );
    return reply.status(200).send({
      success: true,
      message: "Bookings fetched successfully",
      data: bookings,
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

export const createBookingController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Body: CreateBookingInput }>,
  reply: FastifyReply
) => {
  try {
    const booking = await createBooking(app, request.body);
    return reply.status(201).send({
      success: true,
      message: "Booking created successfully",
      data: booking,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "INVALID_TIME_RANGE") {
        return reply.status(400).send({
          success: false,
          message: "End time must be after start time",
          error: { code: "INVALID_TIME_RANGE" },
        });
      }
      if (error.message === "TURF_NOT_FOUND") {
        return reply.status(404).send({
          success: false,
          message: "Turf not found",
          error: { code: "TURF_NOT_FOUND" },
        });
      }
      if (error.message === "SLOT_OVERLAP") {
        return reply.status(409).send({
          success: false,
          message:
            "Double-booking prevented: This time slot overlaps with an existing booking.",
          error: { code: "TURF_UNAVAILABLE" },
        });
      }
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      return reply.status(409).send({
        success: false,
        message: "Concurrent booking conflict detected. Please choose another slot.",
        error: { code: "TURF_UNAVAILABLE" },
      });
    }

    app.log.error(error);
    return reply.status(500).send({
      success: false,
      message: "Internal server error",
      error: { code: "INTERNAL_SERVER_ERROR" },
    });
  }
};