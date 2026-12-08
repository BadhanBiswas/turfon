
import type { FastifyInstance } from "fastify";
import {
    getGamesController,
    createGameController,
    joinGameController
} from "./games.controller.js";

const gamesRoutes = async (app: FastifyInstance) => {

    // Get all games
    app.get("/", async (request, reply) => {
        return getGamesController(app, request, reply);
    });

    // Create a game
    app.post<{
        Body: {
            hostId?: string;
            turfId?: string;
            location?: string;
            startsAt?: string;
            endsAt?: string;
            skillLevel?: string;
            maxPlayers?: number;
            positionsNeeded?: string;
            totalPrice?: number;
        };
    }>("/", async (request, reply) => {
        return createGameController(app, request, reply);
    });

    // Join a game
    app.post<{
        Body: {
            gameId?: string;
            userId?: string;
        };
    }>("/join", async (request, reply) => {
        return joinGameController(app, request, reply);
    });

};

export default gamesRoutes;
