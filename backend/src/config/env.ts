import path from "node:path";
import dotenv from "dotenv";

// Root .env (turfon/.env) holds the shared backend/database configuration.
const here = __dirname;
dotenv.config({ path: path.resolve(here, "../../../.env") });

export const env = {
  port: Number(process.env.PORT ?? 5000),
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? "http://localhost:3000",
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME ?? "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY ?? "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET ?? "",
};