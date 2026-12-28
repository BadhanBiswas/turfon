
import type {
    FastifyInstance,
    FastifyRequest,
    FastifyReply
} from "fastify";

import { registerUser } from "./auth.service.js";

type RegisterBody = {
    name: string;
    email: string;
    phone: string;
    password: string;
};

export const registerController = async (
    app: FastifyInstance,
    request: FastifyRequest<{ Body: RegisterBody }>,
    reply: FastifyReply
) => {
    try {
        const user = await registerUser(app, request.body);

        // Create a JWT containing the registered user's ID
        const token = await reply.jwtSign({
            id: user.id
        });

        // Store the token in an HTTP-only cookie
        return reply
            .setCookie("turfon_token", token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
                path: "/",
                maxAge: 60 * 60 * 24 * 7
            })
            .status(201)
            .send({
                success: true,
                message: "Registration successful",
                user
            });

    } catch (error) {
        if (error instanceof Error && "statusCode" in error) {
            const appError = error as Error & {
                statusCode: number;
                code: string;
            };

            return reply.status(appError.statusCode).send({
                success: false,
                error: appError.message,
                code: appError.code
            });
        }

        app.log.error(error, "Registration failed");

        return reply.status(500).send({
            success: false,
            error: "Registration failed"
        });
    }
};


import { loginUser } from "./auth.service.js";

type LoginBody = {
    identifier: string;
    password: string;
};

export const loginController = async (
    app: FastifyInstance,
    request: FastifyRequest<{ Body: LoginBody }>,
    reply: FastifyReply
) => {
    try {
        const user = await loginUser(app, request.body);

        const token = await reply.jwtSign({
            id: user.id
        });

        return reply
            .setCookie("turfon_token", token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
                path: "/",
                maxAge: 60 * 60 * 24 * 7
            })
            .status(200)
            .send({
                success: true,
                message: "Login successful",
                user
            });

    } catch (error) {
        if (error instanceof Error && "statusCode" in error) {
            const appError = error as Error & {
                statusCode: number;
                code: string;
            };

            return reply.status(appError.statusCode).send({
                success: false,
                error: appError.message,
                code: appError.code
            });
        }

        app.log.error(error, "Login failed");

        return reply.status(500).send({
            success: false,
            error: "Login failed"
        });
    }
};


export const logoutController = async (
    request: FastifyRequest,
    reply: FastifyReply
) => {
    return reply
        .clearCookie("turfon_token", {
            path: "/"
        })
        .status(200)
        .send({
            success: true,
            message: "Logout successful"
        });
};

export const meController = async (
    app: FastifyInstance,
    request: FastifyRequest,
    reply: FastifyReply
) => {
    try {
        await request.jwtVerify();

        const user = await app.prisma.user.findUnique({
            where: {
                id: request.user.id
            },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                roles: {
                    select: {
                        role: {
                            select: {
                                key: true
                            }
                        }
                    }
                }
            }
        });

        if (!user) {
            return reply.status(401).send({
                success: false,
                error: "User not found"
            });
        }

        return reply.send({
            success: true,
            user
        });

    } catch (error) {
        return reply.status(401).send({
            success: false,
            error: "Not authenticated"
        });
    }
};
