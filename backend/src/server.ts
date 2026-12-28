import multipart from "@fastify/multipart";
import Fastify from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import jwt from "@fastify/jwt";
import dotenv from "dotenv";
import { resolve } from "node:path";

import prismaPlugin from "./plugins/prisma.js";
import registerModules from "./modules/index.js";
import { env } from "./config/env.js";

dotenv.config({
    path: resolve(process.cwd(), "../.env")
});

const app = Fastify({ logger: true });

// Test API
app.get("/", async (request, reply) => {
    return { message: "Turfon Backend is running!" };
});

const start = async () => {
    try {
        const jwtSecret = process.env.JWT_SECRET;

        if (!jwtSecret) {
            throw new Error("JWT_SECRET is missing from the environment");
        }

        // Allow requests from the Next.js frontend
        await app.register(cors, {
            origin: env.frontendOrigin,
            credentials: true,
            methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "OPTIONS"]
        });

        // Register cookie support before JWT
        await app.register(cookie);

        // Configure JWT authentication
        await app.register(jwt, {
            secret: jwtSecret,
            cookie: {
                cookieName: "turfon_token",
                signed: false
            }
        });
        // Allow image uploads
        await app.register(multipart, {
              limits: {
                 fileSize: 5 * 1024 * 1024,
                files: 1
             }
        });
        // Register shared Prisma connection
        await app.register(prismaPlugin);

        // Register application modules
        await registerModules(app);

        await app.listen({ port: env.port, host: "0.0.0.0" });

        console.log("Turfon backend running on port 5000");
    } catch (err) {
        app.log.error(err);
        process.exit(1);
    }
};

start();
