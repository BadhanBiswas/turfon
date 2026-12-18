import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  geocodeAndSaveTurf,
  getDirectionsToTurf,
  getTurfLocations,
  type TravelMode,
} from "./maps.service.js";

export const listTurfLocationsController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Querystring: { search?: string } }>,
  reply: FastifyReply
) => {
  try {
    const locations = await getTurfLocations(app, request.query.search);
    return reply.status(200).send({
      success: true,
      message: "Turf locations fetched successfully",
      data: locations,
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

export const getDirectionsController = async (
  app: FastifyInstance,
  request: FastifyRequest<{
    Querystring: { turfId?: string; origin?: string; mode?: TravelMode };
  }>,
  reply: FastifyReply
) => {
  try {
    const { turfId, origin, mode = "driving" } = request.query;
    if (!turfId || !origin?.trim()) {
      return reply.status(400).send({
        success: false,
        message: "Query parameters 'turfId' and 'origin' are required",
        error: { code: "BAD_REQUEST" },
      });
    }

    const result = await getDirectionsToTurf(app, {
      turfId,
      origin: origin.trim(),
      mode,
    });

    return reply.status(200).send({
      success: true,
      message: "Directions fetched successfully",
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

export const geocodeTurfController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) => {
  try {
    const updated = await geocodeAndSaveTurf(app, request.params.id);
    return reply.status(200).send({
      success: true,
      message: "Turf coordinates updated via Google Geocoding API",
      data: updated,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "TURF_NOT_FOUND") {
        return reply.status(404).send({
          success: false,
          message: "Turf not found",
          error: { code: "TURF_NOT_FOUND" },
        });
      }
    if (error.message === "GEOCODE_NOT_FOUND") {
        return reply.status(404).send({
          success: false,
          message: "Could not find coordinates for this turf address",
          error: { code: "GEOCODE_NOT_FOUND" },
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