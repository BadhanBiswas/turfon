import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  createTurf,
  getAllTurfs,
  getTurfById,
  type CreateTurfInput,
} from "./turfs.service.js";

interface TurfQuery {
  location?: string;
  sport?: string;
  surface?: string;
  fieldSize?: string;
  maxPrice?: string;
  floodlights?: string;
  locker?: string;
  parking?: string;
  sort?: string;
}

export const listTurfsController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Querystring: TurfQuery }>,
  reply: FastifyReply
) => {
  try {
    const q = request.query;
    const turfs = await getAllTurfs(app, {
      location: q.location,
      sport: q.sport,
      surface: q.surface,
      fieldSize: q.fieldSize,
      maxPrice: q.maxPrice ? Number(q.maxPrice) : undefined,
      floodlights: q.floodlights === "true",
      locker: q.locker === "true",
      parking: q.parking === "true",
      sort: q.sort,
    });

    return reply.status(200).send({
      success: true,
      message: "Turfs fetched successfully",
      data: turfs,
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

export const getTurfByIdController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) => {
  try {
    const turf = await getTurfById(app, request.params.id);
    if (!turf) {
      return reply.status(404).send({
        success: false,
        message: "Turf not found",
        error: { code: "TURF_NOT_FOUND" },
      });
    }

    return reply.status(200).send({
      success: true,
      message: "Turf fetched successfully",
      data: turf,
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

export const createTurfController = async (
  app: FastifyInstance,
  request: FastifyRequest<{ Body: CreateTurfInput }>,
  reply: FastifyReply
) => {
  try {
    const turf = await createTurf(app, request.body);
    return reply.status(201).send({
      success: true,
      message: "Turf created successfully",
      data: turf,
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