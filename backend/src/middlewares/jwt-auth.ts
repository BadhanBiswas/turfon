import type { FastifyInstance, FastifyRequest } from "fastify";
import { AppError } from "../utils/errors.js";
import type { ActingUser } from "./demo-auth.js";

// Reads the logged-in user from the JWT cookie (turfon_token), like /auth/me does.
export const getLoggedInUser = async (app: FastifyInstance, req: FastifyRequest): Promise<ActingUser> => {
  try {
    await req.jwtVerify();
  } catch {
    throw new AppError("Please log in first", 401, "UNAUTHENTICATED");
  }

  const user = await app.prisma.user.findUnique({
    where: { id: req.user.id },
    include: { roles: { include: { role: true } } },
  });
  if (!user) throw new AppError("User not found", 401, "UNAUTHENTICATED");

  return { id: user.id, name: user.name ?? "Unknown", isAdmin: user.roles.some((r) => r.role.key === "ADMIN") };
};