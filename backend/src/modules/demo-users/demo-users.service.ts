
import type { FastifyInstance } from "fastify";

export const getDemoUsers = async (app: FastifyInstance) => {
    const users = await app.prisma.user.findMany({
        where: {
            email: {
                endsWith: "@turfon.demo"
            }
        },
        select: {
            id: true,
            name: true,
            email: true
        },
        orderBy: {
            name: "asc"
        }
    });

    return users;
};
