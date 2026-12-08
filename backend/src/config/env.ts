import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

// Root .env (turfon/.env) holds the shared backend/database configuration.
const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, "../../../.env") });

export const env = {
  port: Number(process.env.PORT ?? 5000),
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? "http://localhost:3000",
};
