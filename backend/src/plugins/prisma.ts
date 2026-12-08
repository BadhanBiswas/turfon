import type { FastifyInstance } from "fastify";
import { PrismaClient } from "@prisma/client";

// One shared Prisma Client, exposed as app.prisma.
const prismaPlugin = async (app: FastifyInstance) => {
  const prisma = new PrismaClient();
  await prisma.$connect();
  app.decorate("prisma", prisma);
  app.addHook("onClose", async () => {
    await prisma.$disconnect();
  });
};

// Makes app.prisma visible to every route (not only inside this plugin).
(prismaPlugin as unknown as Record<symbol, boolean>)[Symbol.for("skip-override")] = true;

export default prismaPlugin;
