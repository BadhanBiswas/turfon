
import type {
    FastifyInstance,
    FastifyRequest,
    FastifyReply
} from "fastify";

import {
    getMyProfile,
    getPublishedProfiles,
    saveMyProfile
} from "./player-profiles.service.js";

import cloudinary from "../../config/cloudinary.js";

type ProfileBody = {
    image?: string;
    ageRange?: string;
    preferredSport?: string;
    positions?: string[];
    skillLevel?: string;
    isAvailable?: boolean;
    isPublished?: boolean;
};

export const getMyProfileController = async (
    app: FastifyInstance,
    request: FastifyRequest,
    reply: FastifyReply
) => {
    try {
        const profile = await getMyProfile(app, request.user.id);

        return reply.send({
            success: true,
            profile
        });
    } catch (error) {
        app.log.error(error, "Error fetching player profile");

        return reply.status(500).send({
            success: false,
            error: "Failed to fetch player profile"
        });
    }
};

// Get published profiles for the Find Players tab
export const getPublishedProfilesController = async (
    app: FastifyInstance,
    request: FastifyRequest,
    reply: FastifyReply
) => {
    try {
        const profiles = await getPublishedProfiles(
            app,
            request.user.id
        );

        return reply.send({
            success: true,
            profiles
        });
    } catch (error) {
        app.log.error(error, "Error fetching published profiles");

        return reply.status(500).send({
            success: false,
            error: "Failed to fetch published player profiles"
        });
    }
};

export const saveMyProfileController = async (
    app: FastifyInstance,
    request: FastifyRequest<{ Body: ProfileBody }>,
    reply: FastifyReply
) => {
    try {
        const profile = await saveMyProfile(
            app,
            request.user.id,
            request.body ?? {}
        );

        return reply.send({
            success: true,
            message: "Player profile saved successfully",
            profile
        });
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === "INVALID_PROFILE") {
                return reply.status(400).send({
                    success: false,
                    error: "Invalid player profile details"
                });
            }

            if (error.message === "USER_NOT_FOUND") {
                return reply.status(404).send({
                    success: false,
                    error: "User not found"
                });
            }
        }

        app.log.error(error, "Error saving player profile");

        return reply.status(500).send({
            success: false,
            error: "Failed to save player profile"
        });
    }
};

export const uploadProfileImageController = async (
    app: FastifyInstance,
    request: FastifyRequest,
    reply: FastifyReply
) => {
    try {
        const file = await request.file();

        if (!file) {
            return reply.status(400).send({
                success: false,
                error: "Please select an image"
            });
        }

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
            return reply.status(400).send({
                success: false,
                error: "Only JPG, PNG and WEBP images are allowed"
            });
        }

        const buffer = await file.toBuffer();

        if (buffer.length > 5 * 1024 * 1024) {
            return reply.status(400).send({
                success: false,
                error: "Image must be smaller than 5 MB"
            });
        }

        const result = await new Promise<{ secure_url: string }>(
            (resolve, reject) => {
                const upload = cloudinary.uploader.upload_stream(
                    {
                        folder: "turfon/player-profiles",
                        resource_type: "image"
                    },
                    (error, result) => {
                        if (error || !result) {
                            reject(error || new Error("Upload failed"));
                            return;
                        }

                        resolve({
                            secure_url: result.secure_url
                        });
                    }
                );

                upload.end(buffer);
            }
        );

        return reply.send({
            success: true,
            imageUrl: result.secure_url
        });

    } catch (error) {
        app.log.error(error, "Profile image upload failed");

        return reply.status(500).send({
            success: false,
            error: "Failed to upload profile image"
        });
    }
};
