
import type {
    FastifyInstance,
    FastifyReply,
    FastifyRequest
} from "fastify";

import {
    initiateGamePayment,
    verifyGamePayment
} from "./game-payments.service.js";

type InitiateBody = {
    gameId: string;
    invitationId?: string;
    method: "BKASH" | "NAGAD" | "CARD";
};

type VerifyBody = {
    transactionId: string;
    signature: string;
    outcome: "SUCCESS" | "FAILED" | "CANCELLED";
};

const handleError = (
    app: FastifyInstance,
    reply: FastifyReply,
    error: unknown,
    operation: string
) => {
    if (error instanceof Error) {
        const errors: Record<string, { status: number; message: string }> = {
            GAME_NOT_FOUND: {
                status: 404,
                message: "Game not found"
            },
            GAME_ALREADY_STARTED: {
                status: 400,
                message: "This game has already started"
            },
            GAME_FULL: {
                status: 409,
                message: "This game is full"
            },
            ALREADY_JOINED: {
                status: 409,
                message: "You have already joined this game"
            },
            INVITATION_NOT_FOUND: {
                status: 404,
                message: "Invitation not found"
            },
            NOT_INVITATION_RECIPIENT: {
                status: 403,
                message: "You cannot use this invitation"
            },
            INVITATION_ALREADY_RESPONDED: {
                status: 409,
                message: "This invitation is no longer pending"
            },
            FREE_GAME_NOT_PAYABLE: {
                status: 400,
                message: "This game does not require a paid checkout"
            },
            PAYMENT_NOT_FOUND: {
                status: 404,
                message: "Payment transaction not found"
            },
            NOT_PAYMENT_OWNER: {
                status: 403,
                message: "You cannot verify another player's payment"
            },
            ALREADY_PAID: {
                status: 409,
                message: "This payment has already been completed"
            },
            PAYMENT_NOT_PENDING: {
                status: 409,
                message: "This payment is no longer pending"
            },
            PAYMENT_EXPIRED: {
                status: 410,
                message: "Your payment session has expired"
            },
            INVALID_PAYMENT_SIGNATURE: {
                status: 403,
                message: "Payment signature verification failed"
            }
        };

        const knownError = errors[error.message];

        if (knownError) {
            return reply.status(knownError.status).send({
                success: false,
                message: knownError.message,
                error: error.message
            });
        }
    }

    app.log.error(error, operation);

    return reply.status(500).send({
        success: false,
        message: "Internal server error",
        error: "INTERNAL_SERVER_ERROR"
    });
};

// POST /api/v1/game-payments/initiate
export const initiateGamePaymentController = async (
    app: FastifyInstance,
    request: FastifyRequest<{
        Body: InitiateBody;
    }>,
    reply: FastifyReply
) => {
    try {
        const payment = await initiateGamePayment(
            app,
            request.user.id,
            request.body
        );

        return reply.status(201).send({
            success: true,
            message: "Game payment session initiated",
            data: payment
        });
    } catch (error) {
        return handleError(
            app,
            reply,
            error,
            "Error initiating game payment"
        );
    }
};

// POST /api/v1/game-payments/verify
export const verifyGamePaymentController = async (
    app: FastifyInstance,
    request: FastifyRequest<{
        Body: VerifyBody;
    }>,
    reply: FastifyReply
) => {
    try {
        const payment = await verifyGamePayment(
            app,
            request.user.id,
            request.body
        );

        return reply.status(200).send({
            success: true,
            message: `Game payment ${payment.status.toLowerCase()}`,
            data: payment
        });
    } catch (error) {
        return handleError(
            app,
            reply,
            error,
            "Error verifying game payment"
        );
    }
};
