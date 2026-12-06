
import type { FastifyInstance } from "fastify";

// Get all available games
export const getAllGames = async (app: FastifyInstance) => {
    const games = await app.prisma.game.findMany({
        include: {
            host: true,
            _count: {
                select: {
                    participants: true
                }
            }
        },
        orderBy: {
            startsAt: "asc"
        }
    });

    return games.map((game) => ({
        id: game.id,
        hostName: game.host.name,
        hostImage: game.host.image,
        joinedPlayers: game._count.participants,
        maxPlayers: game.maxPlayers,
        positionsNeeded: game.positionsNeeded,
        location: game.location,
        dateTime: game.startsAt.toISOString(),
        endsAt: game.endsAt.toISOString(),
        level: game.skillLevel,
        price: game._count.participants > 0
            ? Math.ceil(game.totalPrice / game._count.participants)
            : game.totalPrice
    }));
};

// Join an existing game
export const joinGame = async (
    app: FastifyInstance,
    gameId: string,
    userId: string
) => {
    const game = await app.prisma.game.findUnique({
        where: { id: gameId },
        include: {
            _count: {
                select: {
                    participants: true
                }
            }
        }
    });

    if (!game) {
        throw new Error("GAME_NOT_FOUND");
    }

    if (game._count.participants >= game.maxPlayers) {
        throw new Error("GAME_FULL");
    }

    const existingParticipant =
        await app.prisma.gameParticipant.findUnique({
            where: {
                gameId_userId: {
                    gameId,
                    userId
                }
            }
        });

    if (existingParticipant) {
        throw new Error("ALREADY_JOINED");
    }

    await app.prisma.gameParticipant.create({
        data: {
            gameId,
            userId
        }
    });

    const updatedGame = await app.prisma.game.findUnique({
        where: { id: gameId },
        include: {
            _count: {
                select: {
                    participants: true
                }
            }
        }
    });

    if (!updatedGame) {
        throw new Error("GAME_UPDATE_FAILED");
    }

    return {
        message: "Successfully joined the game",
        joinedPlayers: updatedGame._count.participants,
        maxPlayers: updatedGame.maxPlayers,
        price: Math.ceil(
            updatedGame.totalPrice / updatedGame._count.participants
        )
    };
};
