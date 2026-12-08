
import Fastify from "fastify";
import cors from "@fastify/cors";
import prismaPlugin from "./plugins/prisma.js";
import registerModules from "./modules/index.js";

const app = Fastify({
    logger: true
});

// Allow requests from Next.js frontend
app.register(cors, {
    origin: "http://localhost:3000",
    methods: ["GET", "HEAD", "POST", "PATCH"]
});
// Register shared Prisma connection
app.register(prismaPlugin);

// Test API
app.get("/", async (request, reply) => {
    return {
        message: "Turfon Backend is running!"
    };
});

// Start server
const start = async () => {
    try {
        // Register all feature modules
        await registerModules(app);

        // Start the backend server
        await app.listen({
            port: 5000,
            host: "0.0.0.0"
        });

        console.log("Turfon backend running on port 5000");
    } catch (err) {
        app.log.error(err);
        process.exit(1);
    }
};

start();
