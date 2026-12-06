
import fp from "fastify-plugin";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";
import { resolve } from "node:path";

// Load the root .env file
dotenv.config({
    path: resolve(process.cwd(), "../.env")
});

const prisma = new PrismaClient();

export default fp(async (app) => {
    app.decorate("prisma", prisma);

    app.addHook("onClose", async () => {
        await prisma.$disconnect();
    });
});
