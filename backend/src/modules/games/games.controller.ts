
import type {
    FastifyInstance,
    FastifyReply,
    FastifyRequest
} from "fastify";

import {
    createGame,
    getAllGames,
    joinGame,
    getMyHostedGames,
    sendGameInvitation,
    getReceivedGameInvitations,
    respondToGameInvitation,
    getMyJoinedGames
} from "./games.service.js";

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
            if (error.message === "PAYMENT_REQUIRED") {
                return reply.status(409).send({
                    error: "Please complete payment before joining this game"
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

// GET /games/my-hosted-games
export const getMyHostedGamesController = async (
    app: FastifyInstance,
    request: FastifyRequest,
    reply: FastifyReply
) => {
    try {
        const games = await getMyHostedGames(
            app,
            request.user.id
        );

        return reply.send({
            success: true,
            games
        });
    } catch (error) {
        app.log.error(error, "Error fetching hosted games");

        return reply.status(500).send({
            success: false,
            error: "Failed to fetch your games"
        });
    }
};

// POST /games/invite
export const sendGameInvitationController = async (
    app: FastifyInstance,
    request: FastifyRequest<{
        Body: {
            gameId?: string;
            receiverId?: string;
        };
    }>,
    reply: FastifyReply
) => {
    try {
        const { gameId, receiverId } = request.body ?? {};

        if (!gameId || !receiverId) {
            return reply.status(400).send({
                success: false,
                error: "Game ID and player ID are required"
            });
        }

        const invitation = await sendGameInvitation(
            app,
            request.user.id,
            gameId,
            receiverId
        );

        return reply.status(201).send({
            success: true,
            message: "Game invitation sent successfully",
            invitation
        });
    } catch (error) {
        if (error instanceof Error) {
            const errors: Record<string, { status: number; message: string }> = {
                INVALID_INVITATION: {
                    status: 400,
                    message: "Invalid invitation details"
                },
                PAYMENT_REQUIRED: {
                    status: 409,
                    message: "Please complete payment before accepting this invitation"
                },
                CANNOT_INVITE_SELF: {
                    status: 400,
                    message: "You cannot invite yourself"
                },
                GAME_NOT_FOUND: {
                    status: 404,
                    message: "Game not found"
                },
                NOT_GAME_HOST: {
                    status: 403,
                    message: "You can only invite players to games you host"
                },
                GAME_ALREADY_STARTED: {
                    status: 400,
                    message: "This game has already started"
                },
                GAME_FULL: {
                    status: 400,
                    message: "This game is already full"
                },
                PLAYER_PROFILE_NOT_FOUND: {
                    status: 404,
                    message: "Published player profile not found"
                },
                PLAYER_UNAVAILABLE: {
                    status: 400,
                    message: "This player is currently unavailable"
                },
                ALREADY_JOINED: {
                    status: 409,
                    message: "This player has already joined the game"
                },
                INVITATION_ALREADY_EXISTS: {
                    status: 409,
                    message: "An invitation already exists for this player and game"
                }
            };

            const knownError = errors[error.message];

            if (knownError) {
                return reply.status(knownError.status).send({
                    success: false,
                    error: knownError.message
                });
            }
        }

        app.log.error(error, "Error sending game invitation");

        return reply.status(500).send({
            success: false,
            error: "Failed to send game invitation"
        });
    }
};

// GET /games/invitations
export const getReceivedGameInvitationsController = async (
    app: FastifyInstance,
    request: FastifyRequest,
    reply: FastifyReply
) => {
    try {
        const invitations = await getReceivedGameInvitations(
            app,
            request.user.id
        );

        return reply.send({
            success: true,
            invitations
        });
    } catch (error) {
        app.log.error(error, "Error fetching received invitations");

        return reply.status(500).send({
            success: false,
            error: "Failed to fetch invitations"
        });
    }
};

// PATCH /games/invitations/:id
export const respondToGameInvitationController = async (
    app: FastifyInstance,
    request: FastifyRequest<{
        Params: {
            id: string;
        };
        Body: {
            status?: string;
        };
    }>,
    reply: FastifyReply
) => {
    try {
        const { id } = request.params;
        const { status } = request.body ?? {};

        if (status !== "ACCEPTED" && status !== "REJECTED") {
            return reply.status(400).send({
                success: false,
                error: "Status must be ACCEPTED or REJECTED"
            });
        }

        const invitation = await respondToGameInvitation(
            app,
            request.user.id,
            id,
            status
        );

        return reply.send({
            success: true,
            message: status === "ACCEPTED"
                ? "Invitation accepted"
                : "Invitation rejected",
            invitation
        });
    } catch (error) {
        if (error instanceof Error) {
            const errors: Record<string, { status: number; message: string }> = {
                INVALID_INVITATION_RESPONSE: {
                    status: 400,
                    message: "Invalid invitation response"
                },
                INVITATION_NOT_FOUND: {
                    status: 404,
                    message: "Invitation not found"
                },
                NOT_INVITATION_RECIPIENT: {
                    status: 403,
                    message: "You cannot respond to this invitation"
                },
                INVITATION_ALREADY_RESPONDED: {
                    status: 409,
                    message: "This invitation has already been responded to"
                },
                GAME_ALREADY_STARTED: {
                    status: 400,
                    message: "This game has already started"
                },
                GAME_FULL: {
                    status: 400,
                    message: "This game is already full"
                },
                ALREADY_JOINED: {
                    status: 409,
                    message: "You have already joined this game"
                }
            };

            const knownError = errors[error.message];

            if (knownError) {
                return reply.status(knownError.status).send({
                    success: false,
                    error: knownError.message
                });
            }
        }

        app.log.error(error, "Error responding to game invitation");

        return reply.status(500).send({
            success: false,
            error: "Failed to respond to invitation"
        });
    }
};

// GET /games/my-joined-games
export const getMyJoinedGamesController = async (
    app: FastifyInstance,
    request: FastifyRequest,
    reply: FastifyReply
) => {
    try {
        const games = await getMyJoinedGames(
            app,
            request.user.id
        );

        return reply.send({
            success: true,
            games
        });
    } catch (error) {
        app.log.error(error, "Error fetching joined games");

        return reply.status(500).send({
            success: false,
            error: "Failed to fetch your joined games"
        });
    }
};
