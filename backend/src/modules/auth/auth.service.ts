
import type { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import { AppError } from "../../utils/errors.js";

type RegisterInput = {
    name: string;
    email: string;
    phone: string;
    password: string;
};

export const registerUser = async (
    app: FastifyInstance,
    input: RegisterInput
) => {
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const phone = input.phone.trim();

    if (!name || !email || !phone || !input.password) {
        throw new AppError(
            "All fields are required",
            400,
            "MISSING_FIELDS"
        );
    }

    if (input.password.length < 8) {
        throw new AppError(
            "Password must be at least 8 characters",
            400,
            "WEAK_PASSWORD"
        );
    }

    const existingUser = await app.prisma.user.findFirst({
        where: {
            OR: [
                { email },
                { phone }
            ]
        }
    });

    if (existingUser) {
        throw new AppError(
            "Email or phone number is already registered",
            409,
            "ACCOUNT_EXISTS"
        );
    }

    const passwordHash = await bcrypt.hash(input.password, 12);

    const user = await app.prisma.$transaction(async (tx) => {
        const userRole = await tx.role.upsert({
            where: { key: "USER" },
            update: {},
            create: {
                key: "USER",
                name: "User"
            }
        });

        return tx.user.create({
            data: {
                name,
                email,
                phone,
                passwordHash,
                roles: {
                    create: {
                        roleId: userRole.id
                    }
                }
            },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                createdAt: true,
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
    });

    return user;
};


type LoginInput = {
    identifier: string;
    password: string;
};

export const loginUser = async (
    app: FastifyInstance,
    input: LoginInput
) => {
    const identifier = input.identifier.trim();
    const password = input.password;

    if (!identifier || !password) {
        throw new AppError(
            "Email/phone and password are required",
            400,
            "MISSING_FIELDS"
        );
    }

    const user = await app.prisma.user.findFirst({
        where: {
            OR: [
                { email: identifier.toLowerCase() },
                { phone: identifier }
            ]
        },
        include: {
            roles: {
                include: {
                    role: true
                }
            }
        }
    });

    if (!user || !user.passwordHash) {
        throw new AppError(
            "Invalid email/phone or password",
            401,
            "INVALID_CREDENTIALS"
        );
    }

    const passwordMatches = await bcrypt.compare(
        password,
        user.passwordHash
    );

    if (!passwordMatches) {
        throw new AppError(
            "Invalid email/phone or password",
            401,
            "INVALID_CREDENTIALS"
        );
    }

    return {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        roles: user.roles.map((userRole) => ({
            key: userRole.role.key
        }))
    };
};
