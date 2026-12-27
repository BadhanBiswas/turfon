
import type { FastifyPluginAsync } from "fastify";

import { searchPlayersWithAI } from "./ai-player-finder.service.js";

type SearchBody = {
    query: string;
};

const searchSchema = {
    body: {
        type: "object",
        required: ["query"],
        additionalProperties: false,
        properties: {
            query: {
                type: "string",
                minLength: 3,
                maxLength: 250
            }
        }
    }
};

const aiPlayerFinderRoutes: FastifyPluginAsync = async (app) => {
    // POST /api/v1/ai-player-finder/search
    app.post<{ Body: SearchBody }>(
        "/search",
        {
            schema: searchSchema,

            // Login required
            preHandler: async (request, reply) => {
                try {
                    await request.jwtVerify();
                } catch {
                    return reply.status(401).send({
                        success: false,
                        message: "Please log in to use AI Player Finder."
                    });
                }
            }
        },
        async (request, reply) => {
            try {
                const result = await searchPlayersWithAI(
                    app,
                    request.user.id,
                    request.body.query
                );

                return reply.status(200).send({
                    success: true,
                    message: "Matching players found.",
                    data: result
                });
            } catch (error) {
                if (error instanceof Error) {
                    if (error.message === "INVALID_SEARCH_QUERY") {
                        return reply.status(400).send({
                            success: false,
                            message: "Please enter a search between 3 and 250 characters."
                        });
                    }

                    if (error.message === "AI_NOT_CONFIGURED") {
                        return reply.status(503).send({
                            success: false,
                            message: "AI Player Finder is not configured."
                        });
                    }

                    if (error.message === "AI_INVALID_RESPONSE") {
                        return reply.status(502).send({
                            success: false,
                            message: "AI could not understand that search. Please try again."
                        });
                    }
                }

                app.log.error(error, "AI Player Finder search failed");

                return reply.status(502).send({
                    success: false,
                    message: "AI Player Finder is temporarily unavailable. Please try again."
                });
            }
        }
    );
};

export default aiPlayerFinderRoutes;
