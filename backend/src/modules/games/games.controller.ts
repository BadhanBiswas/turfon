
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { getAllGames, joinGame } from "./games.service.js";

// GET /games
export const getGamesController = async (
    app: FastifyInstance,
    request: FastifyRequest,
    reply: FastifyReply
) => {
    try {
        const games = await getAllGames(app);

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
            userId?: string;
        };
    }>,
    reply: FastifyReply
) => {
    try {
        const { gameId, userId } = request.body ?? {};

        if (!gameId || !userId) {
            return reply.status(400).send({
                error: "Game ID and User ID are required"
            });
        }

        const result = await joinGame(app, gameId, userId);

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
