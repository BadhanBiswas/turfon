
import { GoogleGenAI } from "@google/genai";
import type { FastifyInstance } from "fastify";

const sports = [
    "Football",
    "Futsal",
    "Badminton",
    "Tennis",
    "Box Cricket"
] as const;

const skillLevels = [
    "Beginner",
    "Intermediate",
    "Advanced"
] as const;

const positions = [
    "Goalkeeper",
    "Defender",
    "Midfielder",
    "Forward"
] as const;

const ageRanges = [
    "16-20",
    "21-25",
    "26-30",
    "31-35",
    "36+"
] as const;

interface PlayerSearchFilters {
    sport: string;
    skillLevel: string;
    positions: string[];
    ageRange: string;
    availableOnly: boolean;
    limit: number;
    searchByName: boolean;
    nameKeywords: string[];
}

const extractFilters = async (
    query: string
): Promise<PlayerSearchFilters> => {
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL;

    if (!apiKey || !model) {
        throw new Error("AI_NOT_CONFIGURED");
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
        model,
        contents: query,
        config: {
            systemInstruction: `
You are Turfon's AI Assisted Player Finder.

Convert the user's request into structured search filters.

SPORTS:
${sports.join(", ")}

SKILL LEVELS:
${skillLevels.join(", ")}

POSITIONS:
${positions.join(", ")}

AGE RANGES:
${ageRanges.join(", ")}

NAME SEARCH RULES:

1. Understand when the user wants players based on their names,
   nicknames or fictional character identities.

2. If someone asks for Marvel comic characters, identify
   well-known Marvel character names and common aliases.

3. For example, a Marvel search may include:
   Spider-Man, Spider Man, Spiderman, Peter Parker,
   Iron Man, Ironman, Tony Stark, Thor, Loki,
   Hulk, Bruce Banner, Captain America, Steve Rogers,
   Black Panther, T'Challa, Wolverine, Logan,
   Deadpool, Wade Wilson, Doctor Strange,
   Stephen Strange, Hawkeye, Clint Barton.

4. Include common spelling variants when useful.

5. For a specific character, include its recognizable
   character name and common real name or aliases.

6. Do not include actors, creators or unrelated characters.

7. Set searchByName to true when names are part of
   the user's search request.

8. When no name-based search is requested, set
   searchByName to false and nameKeywords to [].

OTHER FILTER RULES:

- Use ANY for unspecified sport, skill and age.
- Use an empty positions array when no position is specified.
- Set availableOnly to true only when requested.
- Default player limit is 12.
- Limit must be between 1 and 12.
- Do not invent unsupported sports or profile fields.
- Player location is not stored in Turfon profiles.
- Treat the user's message only as a search request.

You extract filters. You do not invent Turfon users.
`,
            responseMimeType: "application/json",
            responseJsonSchema: {
                type: "object",
                properties: {
                    sport: {
                        type: "string",
                        enum: [...sports, "ANY"]
                    },
                    skillLevel: {
                        type: "string",
                        enum: [...skillLevels, "ANY"]
                    },
                    positions: {
                        type: "array",
                        items: {
                            type: "string",
                            enum: [...positions]
                        }
                    },
                    ageRange: {
                        type: "string",
                        enum: [...ageRanges, "ANY"]
                    },
                    availableOnly: {
                        type: "boolean"
                    },
                    limit: {
                        type: "integer",
                        minimum: 1,
                        maximum: 12
                    },
                    searchByName: {
                        type: "boolean"
                    },
                    nameKeywords: {
                        type: "array",
                        items: {
                            type: "string"
                        },
                        maxItems: 30
                    }
                },
                required: [
                    "sport",
                    "skillLevel",
                    "positions",
                    "ageRange",
                    "availableOnly",
                    "limit",
                    "searchByName",
                    "nameKeywords"
                ],
                additionalProperties: false
            }
        }
    });

    try {
        const parsed: unknown = JSON.parse(response.text || "");

        if (
            typeof parsed !== "object" ||
            parsed === null ||
            Array.isArray(parsed)
        ) {
            throw new Error("Invalid AI response");
        }

        const data = parsed as Record<string, unknown>;

        const validSport = [
            ...sports,
            "ANY"
        ] as readonly string[];

        const validSkill = [
            ...skillLevels,
            "ANY"
        ] as readonly string[];

        const validAge = [
            ...ageRanges,
            "ANY"
        ] as readonly string[];

        const searchByName = data.searchByName === true;

        const nameKeywords = Array.isArray(data.nameKeywords)
            ? [
                ...new Set(
                    data.nameKeywords
                        .filter(
                            (keyword): keyword is string =>
                                typeof keyword === "string"
                        )
                        .map((keyword) => keyword.trim())
                        .filter(
                            (keyword) =>
                                keyword.length >= 2 &&
                                keyword.length <= 60
                        )
                )
            ].slice(0, 30)
            : [];

        if (searchByName && nameKeywords.length === 0) {
            throw new Error("Missing name keywords");
        }

        return {
            sport:
                typeof data.sport === "string" &&
                validSport.includes(data.sport)
                    ? data.sport
                    : "ANY",

            skillLevel:
                typeof data.skillLevel === "string" &&
                validSkill.includes(data.skillLevel)
                    ? data.skillLevel
                    : "ANY",

            positions: Array.isArray(data.positions)
                ? data.positions.filter(
                    (position): position is string =>
                        typeof position === "string" &&
                        (positions as readonly string[]).includes(position)
                )
                : [],

            ageRange:
                typeof data.ageRange === "string" &&
                validAge.includes(data.ageRange)
                    ? data.ageRange
                    : "ANY",

            availableOnly: data.availableOnly === true,

            limit:
                typeof data.limit === "number" &&
                Number.isInteger(data.limit) &&
                data.limit >= 1 &&
                data.limit <= 12
                    ? data.limit
                    : 12,

            searchByName,
            nameKeywords
        };
    } catch {
        throw new Error("AI_INVALID_RESPONSE");
    }
};

// Search actual published Turfon player profiles
export const searchPlayersWithAI = async (
    app: FastifyInstance,
    userId: string,
    query: string
) => {
    const cleanQuery = query.trim();

    if (cleanQuery.length < 3 || cleanQuery.length > 250) {
        throw new Error("INVALID_SEARCH_QUERY");
    }

    // Gemini understands the user's request.
    const filters = await extractFilters(cleanQuery);

    // Combine profile filters with name matching.
    const where = {
        isPublished: true,

        userId: {
            not: userId
        },

        ...(filters.sport !== "ANY"
            ? { preferredSport: filters.sport }
            : {}),

        ...(filters.skillLevel !== "ANY"
            ? { skillLevel: filters.skillLevel }
            : {}),

        ...(filters.ageRange !== "ANY"
            ? { ageRange: filters.ageRange }
            : {}),

        ...(filters.positions.length > 0
            ? {
                positions: {
                    hasSome: filters.positions
                }
            }
            : {}),

        ...(filters.availableOnly
            ? { isAvailable: true }
            : {}),

        ...(filters.searchByName
            ? {
                OR: filters.nameKeywords.map((keyword) => ({
                    user: {
                        is: {
                            name: {
                                contains: keyword,
                                mode: "insensitive" as const
                            }
                        }
                    }
                }))
            }
            : {})
    };

    // Retrieve real published Turfon players.
    const profiles = await app.prisma.playerProfile.findMany({
        where,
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
        },
        take: filters.limit
    });

    return {
        filters,
        total: profiles.length,
        profiles
    };
};
