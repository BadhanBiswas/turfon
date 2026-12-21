
import type { FastifyInstance } from "fastify";
import {
    getGamesController,
    createGameController,
    joinGameController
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

};

export default gamesRoutes;
