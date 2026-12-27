
import type { FastifyPluginAsync } from "fastify";

import {
    initiateGamePaymentController,
    verifyGamePaymentController
} from "./game-payments.controller.js";

const initiateSchema = {
    body: {
        type: "object",
        required: ["gameId", "method"],
        properties: {
            gameId: {
                type: "string",
                minLength: 1
            },
            invitationId: {
                type: "string",
                minLength: 1
            },
            method: {
                type: "string",
                enum: ["BKASH", "NAGAD", "CARD"]
            }
        }
    }
};

const verifySchema = {
    body: {
        type: "object",
        required: ["transactionId", "outcome", "signature"],
        properties: {
            transactionId: {
                type: "string",
                minLength: 1
            },
            outcome: {
                type: "string",
                enum: ["SUCCESS", "FAILED", "CANCELLED"]
            },
            signature: {
                type: "string",
                minLength: 1
            }
        }
    }
};

const gamePaymentsRoutes: FastifyPluginAsync = async (app) => {

    // Initiate game payment (login required)
    app.post("/initiate", {
        schema: initiateSchema,
        preHandler: async (request, reply) => {
            try {
                await request.jwtVerify();
            } catch {
                return reply.status(401).send({
                    success: false,
                    error: "You must be logged in to initiate game payment"
                });
            }
        }
    }, async (request, reply) => {
        return initiateGamePaymentController(
            app,
            request as never,
            reply
        );
    });

    // Verify game payment (login required)
    app.post("/verify", {
        schema: verifySchema,
        preHandler: async (request, reply) => {
            try {
                await request.jwtVerify();
            } catch {
                return reply.status(401).send({
                    success: false,
                    error: "You must be logged in to verify game payment"
                });
            }
        }
    }, async (request, reply) => {
        return verifyGamePaymentController(
            app,
            request as never,
            reply
        );
    });
};

export default gamePaymentsRoutes;
