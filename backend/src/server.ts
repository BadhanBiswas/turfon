import Fastify from "fastify";
import cors from "@fastify/cors";
import { env } from "./config/env.js";
import prismaPlugin from "./plugins/prisma.js";
import registerModules from "./modules/index.js";

const app = Fastify({ logger: true });

await app.register(cors, { origin: env.frontendOrigin, methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"] });
await app.register(prismaPlugin);

app.get("/health", async () => ({ success: true, message: "Turfon backend is running", data: { status: "ok" } }));

await registerModules(app);

try {
  await app.listen({ port: env.port, host: "0.0.0.0" });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
