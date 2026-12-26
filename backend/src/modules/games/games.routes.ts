
import type { FastifyInstance } from "fastify";

import {
    getGamesController,
    createGameController,
    joinGameController,
    getMyHostedGamesController,
    sendGameInvitationController,
    getReceivedGameInvitationsController,
    respondToGameInvitationController,
    getMyJoinedGamesController
} from "./games.controller.js";

const gamesRoutes = async (app: FastifyInstance) => {

    // Get all games (public)
    app.get<{
        Querystring: {
            sport?: string;
            date?: string;
            startTime?: string;
            endTime?: string;
            page?: string;
            limit?: string;
        };
    }>("/", async (request, reply) => {
        return getGamesController(app, request, reply);
    });

    // Create a game (login required)
    app.post<{
        Body: {
            turfId?: string;
            sport?: string;
            location?: string;
            startsAt?: string;
            endsAt?: string;
            skillLevel?: string;
            maxPlayers?: number;
            positionsNeeded?: string;
            totalPrice?: number;
        };
    }>("/", {
        preHandler: async (request, reply) => {
            try {
                await request.jwtVerify();
            } catch {
                return reply.status(401).send({
                    error: "You must be logged in to create a game"
                });
            }
        }
    }, async (request, reply) => {
        return createGameController(app, request, reply);
    });

    // Join a game (login required)
    app.post<{
        Body: {
            gameId?: string;
        };
    }>("/join", {
        preHandler: async (request, reply) => {
            try {
                await request.jwtVerify();
            } catch {
                return reply.status(401).send({
                    error: "You must be logged in to join a game"
                });
            }
        }
    }, async (request, reply) => {
        return joinGameController(app, request, reply);
    });

    // Get my upcoming hosted games (login required)
    app.get("/my-hosted-games", {
        preHandler: async (request, reply) => {
            try {
                await request.jwtVerify();
            } catch {
                return reply.status(401).send({
                    error: "You must be logged in to view your games"
                });
            }
        }
    }, async (request, reply) => {
        return getMyHostedGamesController(app, request, reply);
    });

    // Send a game invitation (login required)
    app.post<{
        Body: {
            gameId?: string;
            receiverId?: string;
        };
    }>("/invite", {
        preHandler: async (request, reply) => {
            try {
                await request.jwtVerify();
            } catch {
                return reply.status(401).send({
                    error: "You must be logged in to invite players"
                });
            }
        }
    }, async (request, reply) => {
        return sendGameInvitationController(app, request, reply);
    });

    // Get received invitations (login required)
    app.get("/invitations", {
        preHandler: async (request, reply) => {
            try {
                await request.jwtVerify();
            } catch {
                return reply.status(401).send({
                    error: "You must be logged in to view invitations"
                });
            }
        }
    }, async (request, reply) => {
        return getReceivedGameInvitationsController(app, request, reply);
    });

    // Accept or reject an invitation (login required)
    app.patch<{
        Params: {
            id: string;
        };
        Body: {
            status?: string;
        };
    }>("/invitations/:id", {
        preHandler: async (request, reply) => {
            try {
                await request.jwtVerify();
            } catch {
                return reply.status(401).send({
                    error: "You must be logged in to respond to invitations"
                });
            }
        }
    }, async (request, reply) => {
        return respondToGameInvitationController(app, request, reply);
    });

    // Get games joined by the current user (login required)
    app.get("/my-joined-games", {
        preHandler: async (request, reply) => {
            try {
                await request.jwtVerify();
            } catch {
                return reply.status(401).send({
                    error: "You must be logged in to view your joined games"
                });
            }
        }
    }, async (request, reply) => {
        return getMyJoinedGamesController(app, request, reply);
    });

};

export default gamesRoutes;
