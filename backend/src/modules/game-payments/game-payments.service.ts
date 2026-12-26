
import crypto from "crypto";
import type { FastifyInstance } from "fastify";

type PaymentMethod = "BKASH" | "NAGAD" | "CARD";
type PaymentOutcome = "SUCCESS" | "FAILED" | "CANCELLED";

interface InitiateGamePaymentInput {
    gameId: string;
    invitationId?: string;
    method: PaymentMethod;
}

interface VerifyGamePaymentInput {
    transactionId: string;
    signature: string;
    outcome: PaymentOutcome;
}

const getSandboxSecret = () =>
    process.env.PAYMENT_SANDBOX_SECRET ||
    "turfon-dev-sandbox-secret-change-me";

// Create signature for game payment
const createSignature = (
    transactionId: string,
    gameId: string,
    userId: string,
    amount: number
) => {
    const payload = `${transactionId}:${gameId}:${userId}:${amount.toFixed(2)}`;

    return crypto
        .createHmac("sha256", getSandboxSecret())
        .update(payload)
        .digest("hex");
};

// Compare signatures safely
const verifySignature = (
    provided: string,
    expected: string
) => {
    const bufA = Buffer.from(provided, "utf8");
    const bufB = Buffer.from(expected, "utf8");

    if (bufA.length !== bufB.length) return false;

    return crypto.timingSafeEqual(bufA, bufB);
};

// Start a game payment session
export const initiateGamePayment = async (
    app: FastifyInstance,
    userId: string,
    input: InitiateGamePaymentInput
) => {
    return app.prisma.$transaction(async (tx) => {
        const now = new Date();

        const game = await tx.game.findUnique({
            where: {
                id: input.gameId
            },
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

        if (game.startsAt <= now) {
            throw new Error("GAME_ALREADY_STARTED");
        }

        const existingParticipant = await tx.gameParticipant.findUnique({
            where: {
                gameId_userId: {
                    gameId: input.gameId,
                    userId
                }
            }
        });

        const isHost = game.hostId === userId;

        if (existingParticipant && !isHost) {
            throw new Error("ALREADY_JOINED");
        }

        // Prevent duplicate payments after successful payment
        const existingPaidPayment = await tx.gamePayment.findFirst({
            where: {
                gameId: input.gameId,
                userId,
                status: "PAID"
            }
        });

        if (existingPaidPayment) {
            throw new Error("ALREADY_PAID");
        }

        // Validate invitation when payment comes from an invitation.
        if (input.invitationId) {
            const invitation = await tx.gameInvitation.findUnique({
                where: {
                    id: input.invitationId
                }
            });

            if (!invitation) {
                throw new Error("INVITATION_NOT_FOUND");
            }

            if (
                invitation.receiverId !== userId ||
                invitation.gameId !== input.gameId
            ) {
                throw new Error("NOT_INVITATION_RECIPIENT");
            }

            if (invitation.status !== "PENDING") {
                throw new Error("INVITATION_ALREADY_RESPONDED");
            }
        }

        // Cancel expired payment sessions for this player and game.
        await tx.gamePayment.updateMany({
            where: {
                gameId: input.gameId,
                userId,
                status: "PENDING",
                expiresAt: {
                    lte: now
                }
            },
            data: {
                status: "CANCELLED"
            }
        });

        // Reuse an existing active session when possible.
        const existingPayment = await tx.gamePayment.findFirst({
            where: {
                gameId: input.gameId,
                userId,
                status: "PENDING",
                expiresAt: {
                    gt: now
                }
            },
            orderBy: {
                createdAt: "desc"
            }
        });

        if (
            existingPayment &&
            existingPayment.invitationId === (input.invitationId ?? null) &&
            existingPayment.method === input.method
        ) {
            return existingPayment;
        }

        // Cancel a previous session if the player starts another one.
        if (existingPayment) {
            await tx.gamePayment.update({
                where: {
                    id: existingPayment.id
                },
                data: {
                    status: "CANCELLED"
                }
            });
        }

        // Get current participants
        const currentParticipants = await tx.gameParticipant.findMany({
            where: {
                gameId: input.gameId
            },
            select: {
                userId: true
            }
        });

        const participantUserIds = currentParticipants.map(
            (participant) => participant.userId
        );

        // Count pending reservations only for players not already participating.
        const pendingReservations = await tx.gamePayment.count({
            where: {
                gameId: input.gameId,
                userId: {
                    notIn: participantUserIds
                },
                status: "PENDING",
                expiresAt: {
                    gt: now
                }
            }
        });

        // The host already occupies a seat, so their payment needs no extra reservation.
        if (
            !isHost &&
            game._count.participants + pendingReservations >= game.maxPlayers
        ) {
            throw new Error("GAME_FULL");
        }
        // Calculate the amount on the server.
        const amount = Math.ceil(game.totalPrice / game.maxPlayers);

        if (amount <= 0) {
            throw new Error("FREE_GAME_NOT_PAYABLE");
        }

        const transactionId =
            `GAME-TXN-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

        const signature = createSignature(
            transactionId,
            game.id,
            userId,
            amount
        );

        const expiresAt = new Date(
            now.getTime() + 15 * 60 * 1000
        );

        return tx.gamePayment.create({
            data: {
                transactionId,
                gameId: game.id,
                userId,
                invitationId: input.invitationId ?? null,
                method: input.method,
                amount,
                currency: "BDT",
                status: "PENDING",
                signature,
                expiresAt
            }
        });
    }, {
        isolationLevel: "Serializable"
    });
};

// Verify a game payment
export const verifyGamePayment = async (
    app: FastifyInstance,
    userId: string,
    input: VerifyGamePaymentInput
) => {
    const payment = await app.prisma.gamePayment.findUnique({
        where: {
            transactionId: input.transactionId
        }
    });

    if (!payment) {
        throw new Error("PAYMENT_NOT_FOUND");
    }

    if (payment.userId !== userId) {
        throw new Error("NOT_PAYMENT_OWNER");
    }

    if (payment.status === "PAID") {
        throw new Error("ALREADY_PAID");
    }

    if (payment.status !== "PENDING") {
        throw new Error("PAYMENT_NOT_PENDING");
    }

    const expectedSignature = createSignature(
        payment.transactionId,
        payment.gameId,
        payment.userId,
        payment.amount
    );

    if (!verifySignature(input.signature, expectedSignature)) {
        throw new Error("INVALID_PAYMENT_SIGNATURE");
    }

    // Expired sessions cannot be completed.
    if (payment.expiresAt <= new Date()) {
        await app.prisma.gamePayment.update({
            where: {
                id: payment.id
            },
            data: {
                status: "CANCELLED"
            }
        });

        throw new Error("PAYMENT_EXPIRED");
    }

    // Handle failed and cancelled sandbox payments.
    if (input.outcome !== "SUCCESS") {
        return app.prisma.gamePayment.update({
            where: {
                id: payment.id
            },
            data: {
                status: input.outcome === "CANCELLED"
                    ? "CANCELLED"
                    : "FAILED"
            }
        });
    }

    // Complete payment and participant creation atomically.
    return app.prisma.$transaction(async (tx) => {
        const currentPayment = await tx.gamePayment.findUnique({
            where: {
                id: payment.id
            }
        });

        if (!currentPayment || currentPayment.status !== "PENDING") {
            throw new Error("PAYMENT_NOT_PENDING");
        }

        if (currentPayment.expiresAt <= new Date()) {
            await tx.gamePayment.update({
                where: {
                    id: payment.id
                },
                data: {
                    status: "CANCELLED"
                }
            });

            throw new Error("PAYMENT_EXPIRED");
        }

        const game = await tx.game.findUnique({
            where: {
                id: payment.gameId
            },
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

        if (game.startsAt <= new Date()) {
            throw new Error("GAME_ALREADY_STARTED");
        }
        const existingParticipant = await tx.gameParticipant.findUnique({
            where: {
                gameId_userId: {
                    gameId: game.id,
                    userId
                }
            }
        });

        const isHost = game.hostId === userId;

        if (existingParticipant && !isHost) {
            throw new Error("ALREADY_JOINED");
        }

        // Check available seats only for new participants
        if (!existingParticipant) {
            const participants = await tx.gameParticipant.findMany({
                where: {
                    gameId: game.id
                },
                select: {
                    userId: true
                }
            });

            const participantIds = participants.map(
                (participant) => participant.userId
            );

            const otherReservations = await tx.gamePayment.count({
                where: {
                    gameId: game.id,
                    id: {
                        not: payment.id
                    },
                    userId: {
                        notIn: participantIds
                    },
                    status: "PENDING",
                    expiresAt: {
                        gt: new Date()
                    }
                }
            });

            if (
                game._count.participants + otherReservations >= game.maxPlayers
            ) {
                throw new Error("GAME_FULL");
            }
        }

        if (existingParticipant) {
            throw new Error("ALREADY_JOINED");
        }

        // Do not take a place reserved by another active payment.
        const otherReservations = await tx.gamePayment.count({
            where: {
                gameId: game.id,
                id: {
                    not: payment.id
                },
                status: "PENDING",
                expiresAt: {
                    gt: new Date()
                }
            }
        });

        if (
            game._count.participants + otherReservations >=
            game.maxPlayers
        ) {
            throw new Error("GAME_FULL");
        }

        // Check that the invitation is still valid.
        if (payment.invitationId) {
            const invitation = await tx.gameInvitation.findUnique({
                where: {
                    id: payment.invitationId
                }
            });

            if (!invitation) {
                throw new Error("INVITATION_NOT_FOUND");
            }

            if (
                invitation.receiverId !== userId ||
                invitation.gameId !== game.id ||
                invitation.status !== "PENDING"
            ) {
                throw new Error("INVITATION_ALREADY_RESPONDED");
            }
        }

        const updatedPayment = await tx.gamePayment.update({
            where: {
                id: payment.id
            },
            data: {
                status: "PAID",
                gatewayRef:
                    `SBX-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
                paidAt: new Date()
            }
        });

        // The player joins only after successful payment.
        if (!existingParticipant) {
            await tx.gameParticipant.create({
                data: {
                    gameId: game.id,
                    userId
                }
            });
        }

        // Accept the invitation only after payment succeeds.
        if (payment.invitationId) {
            await tx.gameInvitation.update({
                where: {
                    id: payment.invitationId
                },
                data: {
                    status: "ACCEPTED"
                }
            });
        }

        return updatedPayment;
    }, {
        isolationLevel: "Serializable"
    });
};
