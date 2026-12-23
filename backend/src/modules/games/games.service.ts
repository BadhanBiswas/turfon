
import type { FastifyInstance } from "fastify";

interface CreateGameInput {
    turfId?: string;
    location?: string;
    startsAt?: string;
    endsAt?: string;
    sport?: string;
    skillLevel?: string;
    maxPlayers?: number;
    positionsNeeded?: string;
    totalPrice?: number;
}

interface GameFilters {
    sport?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
    page?: string;
    limit?: string;
}

export const createGame = async (
    app: FastifyInstance,
    userId: string,
    input: CreateGameInput
) => {
    const startsAt = input.startsAt ? new Date(input.startsAt) : null;
    const endsAt = input.endsAt ? new Date(input.endsAt) : null;
    const maxPlayers = Number(input.maxPlayers);
    const totalPrice = Number(input.totalPrice);
    const sport = input.sport || "Football";

    if (
        !input.location?.trim() ||
        !startsAt ||
        !endsAt ||
        !input.skillLevel?.trim() ||
        !["Football", "Futsal"].includes(sport) ||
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

    const host = await app.prisma.user.findUnique({
        where: { id: userId }
    });

    if (!host) {
        throw new Error("HOST_NOT_FOUND");
    }

    if (input.turfId) {
        const turf = await app.prisma.turf.findUnique({
            where: { id: input.turfId }
        });

        if (!turf) {
            throw new Error("TURF_NOT_FOUND");
        }
    }

    const game = await app.prisma.game.create({
        data: {
            hostId: userId,
            location: input.location.trim(),
            sport,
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
            userId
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
        sport: game.sport,
        dateTime: game.startsAt.toISOString(),
        endsAt: game.endsAt.toISOString(),
        level: game.skillLevel,
        price: Math.ceil(game.totalPrice / participantCount)
    };
};

// Get games with filters and pagination
export const getAllGames = async (
    app: FastifyInstance,
    filters: GameFilters = {}
) => {
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(filters.limit) || 9));

    const where: any = {};

    if (filters.sport && ["Football", "Futsal"].includes(filters.sport)) {
        where.sport = filters.sport;
    }

    // Build the selected date and time range in Bangladesh time.
    if (filters.date) {
        const startTime = filters.startTime || "00:00";
        const endTime = filters.endTime || "23:59";

        const validTime = (time: string) => {
            return /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);
        };

        if (validTime(startTime) && validTime(endTime)) {
            const startDate = new Date(
                `${filters.date}T${startTime}:00+06:00`
            );

            const endDate = new Date(
                `${filters.date}T${endTime}:59.999+06:00`
            );

            if (
                !Number.isNaN(startDate.getTime()) &&
                !Number.isNaN(endDate.getTime()) &&
                endDate >= startDate
            ) {
                where.startsAt = {
                    gte: startDate,
                    lte: endDate
                };
            }
        }
    }

    const [games, total] = await Promise.all([
        app.prisma.game.findMany({
            where,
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
            },
            skip: (page - 1) * limit,
            take: limit
        }),
        app.prisma.game.count({ where })
    ]);

    return {
        games: games.map((game) => ({
            id: game.id,
            hostName: game.host.name,
            hostImage: game.host.image,
            joinedPlayers: game._count.participants,
            maxPlayers: game.maxPlayers,
            positionsNeeded: game.positionsNeeded,
            location: game.location,
            sport: game.sport,
            dateTime: game.startsAt.toISOString(),
            endsAt: game.endsAt.toISOString(),
            level: game.skillLevel,
            price: game._count.participants > 0
                ? Math.ceil(game.totalPrice / game._count.participants)
                : game.totalPrice
        })),
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    };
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

// Get my upcoming games for player invitations
export const getMyHostedGames = async (
    app: FastifyInstance,
    userId: string
) => {
    const games = await app.prisma.game.findMany({
        where: {
            hostId: userId,
            startsAt: {
                gt: new Date()
            }
        },
        include: {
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

    return games
        .filter((game) => game._count.participants < game.maxPlayers)
        .map((game) => ({
            id: game.id,
            sport: game.sport,
            location: game.location,
            startsAt: game.startsAt.toISOString(),
            endsAt: game.endsAt.toISOString(),
            joinedPlayers: game._count.participants,
            maxPlayers: game.maxPlayers
        }));
};

// Send a game invitation
export const sendGameInvitation = async (
    app: FastifyInstance,
    senderId: string,
    gameId: string,
    receiverId: string
) => {
    if (!gameId || !receiverId) {
        throw new Error("INVALID_INVITATION");
    }

    if (senderId === receiverId) {
        throw new Error("CANNOT_INVITE_SELF");
    }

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

    if (game.hostId !== senderId) {
        throw new Error("NOT_GAME_HOST");
    }

    if (game.startsAt <= new Date()) {
        throw new Error("GAME_ALREADY_STARTED");
    }

    if (game._count.participants >= game.maxPlayers) {
        throw new Error("GAME_FULL");
    }

    const receiverProfile = await app.prisma.playerProfile.findUnique({
        where: {
            userId: receiverId
        }
    });

    if (!receiverProfile || !receiverProfile.isPublished) {
        throw new Error("PLAYER_PROFILE_NOT_FOUND");
    }

    if (!receiverProfile.isAvailable) {
        throw new Error("PLAYER_UNAVAILABLE");
    }

    const existingParticipant =
        await app.prisma.gameParticipant.findUnique({
            where: {
                gameId_userId: {
                    gameId,
                    userId: receiverId
                }
            }
        });

    if (existingParticipant) {
        throw new Error("ALREADY_JOINED");
    }

    const existingInvitation =
        await app.prisma.gameInvitation.findUnique({
            where: {
                gameId_receiverId: {
                    gameId,
                    receiverId
                }
            }
        });

    if (existingInvitation) {
        throw new Error("INVITATION_ALREADY_EXISTS");
    }

    return app.prisma.gameInvitation.create({
        data: {
            gameId,
            senderId,
            receiverId
        }
    });
};

// Get invitations received by a player
export const getReceivedGameInvitations = async (
    app: FastifyInstance,
    userId: string
) => {
    return app.prisma.gameInvitation.findMany({
        where: {
            receiverId: userId
        },
        include: {
            sender: {
                select: {
                    id: true,
                    name: true,
                    image: true
                }
            },
            game: {
                select: {
                    id: true,
                    sport: true,
                    location: true,
                    startsAt: true,
                    endsAt: true,
                    skillLevel: true
                }
            }
        },
        orderBy: {
            createdAt: "desc"
        }
    });
};

// Accept or reject a received invitation
export const respondToGameInvitation = async (
    app: FastifyInstance,
    userId: string,
    invitationId: string,
    status: "ACCEPTED" | "REJECTED"
) => {
    if (!["ACCEPTED", "REJECTED"].includes(status)) {
        throw new Error("INVALID_INVITATION_RESPONSE");
    }

    const invitation = await app.prisma.gameInvitation.findUnique({
        where: {
            id: invitationId
        },
        include: {
            game: {
                include: {
                    _count: {
                        select: {
                            participants: true
                        }
                    }
                }
            }
        }
    });

    if (!invitation) {
        throw new Error("INVITATION_NOT_FOUND");
    }

    if (invitation.receiverId !== userId) {
        throw new Error("NOT_INVITATION_RECIPIENT");
    }

    if (invitation.status !== "PENDING") {
        throw new Error("INVITATION_ALREADY_RESPONDED");
    }

    if (status === "ACCEPTED") {
        if (invitation.game.startsAt <= new Date()) {
            throw new Error("GAME_ALREADY_STARTED");
        }

        if (
            invitation.game._count.participants >=
            invitation.game.maxPlayers
        ) {
            throw new Error("GAME_FULL");
        }

        const existingParticipant =
            await app.prisma.gameParticipant.findUnique({
                where: {
                    gameId_userId: {
                        gameId: invitation.gameId,
                        userId
                    }
                }
            });

        if (existingParticipant) {
            throw new Error("ALREADY_JOINED");
        }
    }

    return app.prisma.gameInvitation.update({
        where: {
            id: invitationId
        },
        data: {
            status
        }
    });
};
