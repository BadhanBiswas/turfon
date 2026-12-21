
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { createGame, getAllGames, joinGame } from "./games.service.js";

type GameFilters = {
    sport?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
    page?: string;
    limit?: string;
};

export const createGameController = async (
    app: FastifyInstance,
    request: FastifyRequest<{
        Body: {
            turfId?: string;
            location?: string;
            startsAt?: string;
            endsAt?: string;
            sport?: string;
            skillLevel?: string;
            maxPlayers?: number;
            positionsNeeded?: string;
            totalPrice?: number;
        };
    }>,
    reply: FastifyReply
) => {
    try {
        const result = await createGame(
            app,
            request.user.id,
            request.body ?? {}
        );

        return reply.status(201).send(result);
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === "HOST_NOT_FOUND") {
                return reply.status(404).send({
                    error: "Authenticated user not found"
                });
            }

            if (error.message === "TURF_NOT_FOUND") {
                return reply.status(400).send({
                    error: "Selected turf does not exist"
                });
            }

            if (error.message === "INVALID_GAME") {
                return reply.status(400).send({
                    error: "Invalid game details"
                });
            }
        }

        app.log.error(error, "Error creating game");

        return reply.status(500).send({
            error: "Failed to create game"
        });
    }
};

// GET /games
export const getGamesController = async (
    app: FastifyInstance,
    request: FastifyRequest<{
        Querystring: GameFilters;
    }>,
    reply: FastifyReply
) => {
    try {
        const games = await getAllGames(app, request.query);

        return reply.send(games);
    } catch (error) {
        app.log.error(error, "Error fetching games");

        return reply.status(500).send({
            error: "Failed to fetch games"
        });
    }
};

// POST /games/join
export const joinGameController = async (
    app: FastifyInstance,
    request: FastifyRequest<{
        Body: {
            gameId?: string;
        };
    }>,
    reply: FastifyReply
) => {
    try {
        const { gameId } = request.body ?? {};

        if (!gameId) {
            return reply.status(400).send({
                error: "Game ID is required"
            });
        }

        const result = await joinGame(
            app,
            gameId,
            request.user.id
        );

        return reply.send(result);
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === "GAME_NOT_FOUND") {
                return reply.status(404).send({
                    error: "Game not found"
                });
            }

            if (error.message === "GAME_FULL") {
                return reply.status(400).send({
                    error: "This game is already full"
                });
            }

            if (error.message === "ALREADY_JOINED") {
                return reply.status(409).send({
                    error: "You have already joined this game"
                });
            }
        }

        app.log.error(error, "Error joining game");

        return reply.status(500).send({
            error: "Failed to join game"
        });
    }
};
