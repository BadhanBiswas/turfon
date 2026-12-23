
import type { FastifyInstance } from "fastify";

interface PlayerProfileInput {
    image?: string;
    ageRange?: string;
    preferredSport?: string;
    positions?: string[];
    skillLevel?: string;
    isAvailable?: boolean;
    isPublished?: boolean;
}

const validAgeRanges = ["16-20", "21-25", "26-30", "31-35", "36+"];
const validSports = ["Football", "Futsal", "Badminton", "Tennis", "Box Cricket"];
const validSkillLevels = ["Beginner", "Intermediate", "Advanced"];

export const getMyProfile = async (
    app: FastifyInstance,
    userId: string
) => {
    return app.prisma.playerProfile.findUnique({
        where: { userId },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    image: true
                }
            }
        }
    });
};

// Get published profiles for player discovery
export const getPublishedProfiles = async (
    app: FastifyInstance,
    userId: string
) => {
    return app.prisma.playerProfile.findMany({
        where: {
            isPublished: true,
            userId: {
                not: userId
            }
        },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    image: true
                }
            }
        },
        orderBy: {
            createdAt: "desc"
        }
    });
};

export const saveMyProfile = async (
    app: FastifyInstance,
    userId: string,
    input: PlayerProfileInput
) => {
    if (
        !input.ageRange ||
        !validAgeRanges.includes(input.ageRange) ||
        !input.preferredSport ||
        !validSports.includes(input.preferredSport) ||
        !input.skillLevel ||
        !validSkillLevels.includes(input.skillLevel) ||
        !Array.isArray(input.positions) ||
        input.positions.length === 0 ||
        input.positions.some(position => typeof position !== "string" || !position.trim())
    ) {
        throw new Error("INVALID_PROFILE");
    }

    const user = await app.prisma.user.findUnique({
        where: { id: userId }
    });

    if (!user) {
        throw new Error("USER_NOT_FOUND");
    }

    if (input.image !== undefined) {
        await app.prisma.user.update({
            where: { id: userId },
            data: { image: input.image.trim() || null }
        });
    }

    return app.prisma.playerProfile.upsert({
        where: { userId },
        create: {
            userId,
            ageRange: input.ageRange,
            preferredSport: input.preferredSport,
            positions: input.positions,
            skillLevel: input.skillLevel,
            isAvailable: input.isAvailable ?? false,
            isPublished: input.isPublished ?? false
        },
        update: {
            ageRange: input.ageRange,
            preferredSport: input.preferredSport,
            positions: input.positions,
            skillLevel: input.skillLevel,
            isAvailable: input.isAvailable ?? false,
            isPublished: input.isPublished ?? false
        },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    image: true
                }
            }
        }
    });
};
