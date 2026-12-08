
import type { FastifyInstance } from "fastify";

interface CreateGameInput {
    hostId?: string;
    turfId?: string;
    location?: string;
    startsAt?: string;
    endsAt?: string;
    skillLevel?: string;
    maxPlayers?: number;
    positionsNeeded?: string;
    totalPrice?: number;
}

export const createGame = async (
    app: FastifyInstance,
    input: CreateGameInput
) => {
    const startsAt = input.startsAt ? new Date(input.startsAt) : null;
    const endsAt = input.endsAt ? new Date(input.endsAt) : null;
    const maxPlayers = Number(input.maxPlayers);
    const totalPrice = Number(input.totalPrice);

    if (
        //!input.hostId ||
        !input.location?.trim() ||
        !startsAt ||
        !endsAt ||
        !input.skillLevel?.trim() ||
        !Number.isInteger(maxPlayers) ||
        maxPlayers < 1 ||
        !Number.isInteger(totalPrice) ||
        totalPrice < 0 ||
        Number.isNaN(startsAt.getTime()) ||
        Number.isNaN(endsAt.getTime()) ||
        endsAt <= startsAt
    ) {
        throw new Error("INVALID_GAME");
    }

    const host = await app.prisma.user.upsert({
    where: { email: "badhan@turfon.demo" },
    update: {},
    create: {
        name: "Mishtiano Ronaldo",
        email: "badhan@turfon.demo"
    }
});
    if (!host) throw new Error("HOST_NOT_FOUND");

    if (input.turfId) {
        const turf = await app.prisma.turf.findUnique({
            where: { id: input.turfId }
        });
        if (!turf) throw new Error("TURF_NOT_FOUND");
    }

    const game = await app.prisma.game.create({
        data: {
            hostId: host.id,
            location: input.location.trim(),
            startsAt,
            endsAt,
            skillLevel: input.skillLevel.trim(),
            maxPlayers,
            positionsNeeded: input.positionsNeeded?.trim() || "Any position",
            totalPrice
        },
        include: {
            host: true,
            _count: {
                select: { participants: true }
            }
        }
    });

    await app.prisma.gameParticipant.create({
        data: {
            gameId: game.id,
            userId: host.id
        }
    });

    const participantCount = game._count.participants + 1;

    return {
        id: game.id,
        hostName: game.host.name,
        hostImage: game.host.image,
        joinedPlayers: participantCount,
        maxPlayers: game.maxPlayers,
        positionsNeeded: game.positionsNeeded,
        location: game.location,
        dateTime: game.startsAt.toISOString(),
        endsAt: game.endsAt.toISOString(),
        level: game.skillLevel,
        price: Math.ceil(game.totalPrice / participantCount)
    };
};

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
