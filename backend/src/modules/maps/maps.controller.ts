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
      message: "Directions fetched successfully via Mapbox",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "MAPBOX_TOKEN_MISSING") {
        return reply.status(500).send({
          success: false,
          message: "MAPBOX_ACCESS_TOKEN is not configured in .env",
          error: { code: "MAPBOX_TOKEN_MISSING" },
        });
      }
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
          message: "Could not geocode turf location on Mapbox",
          error: { code: "GEOCODE_NOT_FOUND" },
        });
      }
      if (error.message === "ORIGIN_GEOCODE_NOT_FOUND") {
        return reply.status(404).send({
          success: false,
          message: "Could not find your starting address. Try a clearer Dhaka area or GPS.",
          error: { code: "ORIGIN_GEOCODE_NOT_FOUND" },
        });
      }
      if (error.message === "ROUTE_NOT_FOUND") {
        return reply.status(404).send({
          success: false,
          message: "No route found between starting location and turf",
          error: { code: "ROUTE_NOT_FOUND" },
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

export const geocodeTurfController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) => {
  try {
    const updated = await geocodeAndSaveTurf(app, request.params.id);
    return reply.status(200).send({
      success: true,
      message: "Turf coordinates updated via Mapbox Geocoding API",
      data: updated,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "MAPBOX_TOKEN_MISSING") {
        return reply.status(500).send({
          success: false,
          message: "MAPBOX_ACCESS_TOKEN is missing in .env",
          error: { code: "MAPBOX_TOKEN_MISSING" },
        });
      }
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