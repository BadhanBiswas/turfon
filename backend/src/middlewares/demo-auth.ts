import type { FastifyInstance, FastifyRequest } from "fastify";
import { AppError } from "../utils/errors.js";

export type ActingUser = { id: string; name: string; isAdmin: boolean };

// Temporary stand-in for real auth: the frontend sends the selected demo user in `x-demo-user-id`.
// Replace this one function when real authentication is added.
export const getActingUser = async (app: FastifyInstance, req: FastifyRequest): Promise<ActingUser> => {
  const id = req.headers["x-demo-user-id"];
  if (typeof id !== "string" || !id) throw new AppError("Select a demo user first", 401, "UNAUTHENTICATED");
  const user = await app.prisma.user.findUnique({ where: { id }, include: { roles: { include: { role: true } } } });
  if (!user) throw new AppError("User not found", 401, "UNAUTHENTICATED");
  return { id: user.id, name: user.name ?? "Unknown", isAdmin: user.roles.some((r) => r.role.key === "ADMIN") };
};
