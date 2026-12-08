import type { FastifyInstance } from "fastify";

export const getAllDemoUsers = async (app: FastifyInstance) =>
  app.prisma.user.findMany({ select: { id: true, name: true, email: true } });
