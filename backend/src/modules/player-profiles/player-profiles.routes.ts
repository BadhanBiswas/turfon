
import type { FastifyInstance } from "fastify";

import {
    getMyProfileController,
    getPublishedProfilesController,
    saveMyProfileController,
    uploadProfileImageController
} from "./player-profiles.controller.js";

const playerProfilesRoutes = async (app: FastifyInstance) => {

    // Get my player profile (login required)
    app.get("/me", {
        preHandler: async (request, reply) => {
            try {
                await request.jwtVerify();
            } catch {
                return reply.status(401).send({
                    success: false,
                    error: "You must be logged in to view your profile"
                });
            }
        }
    }, async (request, reply) => {
        return getMyProfileController(app, request, reply);
    });

    // Get published player profiles (login required)
    app.get("/discover", {
        preHandler: async (request, reply) => {
            try {
                await request.jwtVerify();
            } catch {
                return reply.status(401).send({
                    success: false,
                    error: "You must be logged in to discover players"
                });
            }
        }
    }, async (request, reply) => {
        return getPublishedProfilesController(app, request, reply);
    });

    // Create or update my player profile (login required)
    app.put<{
        Body: {
            image?: string;
            ageRange?: string;
            preferredSport?: string;
            positions?: string[];
            skillLevel?: string;
            isAvailable?: boolean;
            isPublished?: boolean;
        };
    }>("/me", {
        preHandler: async (request, reply) => {
            try {
                await request.jwtVerify();
            } catch {
                return reply.status(401).send({
                    success: false,
                    error: "You must be logged in to save your profile"
                });
            }
        }
    }, async (request, reply) => {
        return saveMyProfileController(app, request, reply);
    });

    // Upload profile image (login required)
    app.post("/upload-image", {
        preHandler: async (request, reply) => {
            try {
                await request.jwtVerify();
            } catch {
                return reply.status(401).send({
                    success: false,
                    error: "You must be logged in to upload an image"
                });
            }
        }
    }, async (request, reply) => {
        return uploadProfileImageController(app, request, reply);
    });

};

export default playerProfilesRoutes;
