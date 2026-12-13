
import "fastify";
import "@fastify/jwt";
import type { PrismaClient } from "@prisma/client";

declare module "fastify" {
    interface FastifyInstance {
        prisma: PrismaClient;
    }
}

declare module "@fastify/jwt" {
    interface FastifyJWT {
        payload: {
            id: string;
        };
        user: {
            id: string;
        };
    }
}
