
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { authGet, authPut, authUpload } from "@/lib/api";

const ageRanges = ["16-20", "21-25", "26-30", "31-35", "36+"];
const sports = ["Football", "Futsal", "Badminton", "Tennis", "Box Cricket"];
const positions = ["Goalkeeper", "Defender", "Midfielder", "Forward"];
const skillLevels = ["Beginner", "Intermediate", "Advanced"];

interface PlayerProfile {
    id: string;
    ageRange: string;
    preferredSport: string;
    positions: string[];
    skillLevel: string;
    isAvailable: boolean;
    isPublished: boolean;
    user: {
        id: string;
        name: string;
        image: string | null;
    };
}

interface ProfileResponse {
    success: boolean;
    profile: PlayerProfile | null;
}

interface UploadResponse {
    success: boolean;
    imageUrl: string;
}

export default function PlayerProfilePage() {
    const { user, loading } = useAuth();
    const router = useRouter();

    const [profileLoading, setProfileLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [message, setMessage] = useState("");
    const [image, setImage] = useState("");
    const [ageRange, setAgeRange] = useState("");
    const [preferredSport, setPreferredSport] = useState("Football");
    const [selectedPositions, setSelectedPositions] = useState<string[]>([]);
    const [skillLevel, setSkillLevel] = useState("");
    const [isAvailable, setIsAvailable] = useState(false);
    const [isPublished, setIsPublished] = useState(false);

    useEffect(() => {
        if (!loading && !user) {
            router.replace("/login");
        }
    }, [loading, user, router]);

    useEffect(() => {
        if (!user) return;

        const loadProfile = async () => {
            try {
                const response = await authGet<ProfileResponse>(
                    "/api/v1/player-profiles/me"
                );

                const profile = response.profile;

                if (profile) {
                    setImage(profile.user.image || "");
                    setAgeRange(profile.ageRange);
                    setPreferredSport(profile.preferredSport);
                    setSelectedPositions(profile.positions);
                    setSkillLevel(profile.skillLevel);
                    setIsAvailable(profile.isAvailable);
                    setIsPublished(profile.isPublished);
                }
            } catch (error) {
                setMessage(
                    error instanceof Error
                        ? error.message
                        : "Could not load your profile."
                );
            } finally {
                setProfileLoading(false);
            }
        };

        loadProfile();
    }, [user]);

    const handleImageUpload = async (file?: File) => {
        if (!file) return;

        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

        if (!allowedTypes.includes(file.type)) {
            setMessage("Only JPG, PNG and WEBP images are allowed.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setMessage("Image must be smaller than 5 MB.");
            return;
        }

        setUploading(true);
        setMessage("Uploading your image...");

        try {
            const formData = new FormData();
            formData.append("file", file);

            const response = await authUpload<UploadResponse>(
                "/api/v1/player-profiles/upload-image",
                formData
            );

            setImage(response.imageUrl);
            setMessage("Image uploaded! Save your profile to keep the change.");
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Could not upload your image."
            );
        } finally {
            setUploading(false);
        }
    };

    const togglePosition = (position: string) => {
        setSelectedPositions((current) =>
            current.includes(position)
                ? current.filter((item) => item !== position)
                : [...current, position]
        );
    };

    // Save or publish player profile
    const saveProfile = async (publish = false) => {
        if (
            !ageRange ||
            !preferredSport ||
            selectedPositions.length === 0 ||
            !skillLevel
        ) {
            setMessage("Please complete all profile fields.");
            return;
        }

        setSaving(true);
        setMessage("");

        const wasPublished = isPublished;
        const publishStatus = publish || wasPublished;

        try {
            await authPut<ProfileResponse>(
                "/api/v1/player-profiles/me",
                {
                    image,
                    ageRange,
                    preferredSport,
                    positions: selectedPositions,
                    skillLevel,
                    isAvailable,
                    isPublished: publishStatus,
                }
            );

            setIsPublished(publishStatus);

            if (publish) {
                const confirmation = wasPublished
                    ? "Your published player profile has been updated successfully!"
                    : "Your player profile has been published successfully!";

                alert(confirmation);
                router.push("/games?tab=players");
            } else if (wasPublished) {
                setMessage(
                    "Your published player profile has been updated successfully!"
                );
            } else {
                setMessage("Your profile has been saved successfully!");
            }
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Could not save your profile."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading || profileLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                Loading your profile...
            </div>
        );
    }

    if (!user) return null;

    return (
        <main className="min-h-screen px-4 py-10">
            <div className="max-w-3xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">
                        Player Profile
                    </h1>
                    <p className="text-gray-500 mt-2">
                        Create your player profile and let other players
                        discover you.
                    </p>
                </div>

                <div className="bg-white border border-gray-200 rounded-2xl p-6 md:p-8 shadow-sm space-y-7">

                    {/* Profile picture */}
                    <section>
                        <h2 className="font-semibold text-gray-900 mb-3">
                            Profile Picture
                        </h2>

                        <div className="flex items-center gap-4">
                            <div className="w-20 h-20 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center shrink-0">
                                {image ? (
                                    <img
                                        src={image}
                                        alt="Profile preview"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <span className="text-2xl text-gray-400">
                                        {user.name.charAt(0).toUpperCase()}
                                    </span>
                                )}
                            </div>

                            <div className="flex-1">
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Upload profile picture
                                </label>

                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    disabled={uploading}
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        handleImageUpload(file);
                                        e.target.value = "";
                                    }}
                                    className="w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-green-50 file:text-green-700 file:font-semibold hover:file:bg-green-100 disabled:opacity-50"
                                />

                                <p className="text-xs text-gray-500 mt-2">
                                    JPG, PNG or WEBP. Maximum size: 5 MB.
                                </p>

                                {uploading && (
                                    <p className="text-sm text-green-600 mt-2">
                                        Uploading image...
                                    </p>
                                )}
                            </div>
                        </div>
                    </section>

                    <hr />

                    {/* Age range */}
                    <section>
                        <label className="block font-semibold text-gray-900 mb-3">
                            Age Range
                        </label>

                        <select
                            value={ageRange}
                            onChange={(e) => setAgeRange(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-green-500"
                        >
                            <option value="">Select your age range</option>
                            {ageRanges.map((age) => (
                                <option key={age} value={age}>
                                    {age}
                                </option>
                            ))}
                        </select>
                    </section>

                    {/* Preferred sport */}
                    <section>
                        <label className="block font-semibold text-gray-900 mb-3">
                            Preferred Sport
                        </label>

                        <select
                            value={preferredSport}
                            onChange={(e) => setPreferredSport(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-green-500"
                        >
                            {sports.map((sport) => (
                                <option key={sport} value={sport}>
                                    {sport}
                                </option>
                            ))}
                        </select>
                    </section>

                    {/* Playing positions */}
                    <section>
                        <h2 className="font-semibold text-gray-900 mb-1">
                            Playing Position
                        </h2>
                        <p className="text-sm text-gray-500 mb-3">
                            Select all positions you can play.
                        </p>

                        <div className="grid grid-cols-2 gap-3">
                            {positions.map((position) => (
                                <label
                                    key={position}
                                    className={`flex items-center gap-3 border rounded-lg p-3 cursor-pointer ${
                                        selectedPositions.includes(position)
                                            ? "border-green-600 bg-green-50"
                                            : "border-gray-200"
                                    }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedPositions.includes(position)}
                                        onChange={() => togglePosition(position)}
                                        className="accent-green-600"
                                    />
                                    <span className="text-sm font-medium">
                                        {position}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </section>

                    {/* Skill level */}
                    <section>
                        <label className="block font-semibold text-gray-900 mb-3">
                            Skill Level
                        </label>

                        <select
                            value={skillLevel}
                            onChange={(e) => setSkillLevel(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-green-500"
                        >
                            <option value="">Select your skill level</option>
                            {skillLevels.map((level) => (
                                <option key={level} value={level}>
                                    {level}
                                </option>
                            ))}
                        </select>
                    </section>

                    <hr />

                    {/* Availability */}
                    <section className="flex items-center justify-between gap-4">
                        <div>
                            <h2 className="font-semibold text-gray-900">
                                Availability
                            </h2>
                            <p className="text-sm text-gray-500 mt-1">
                                Let other players know if you are available.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setIsAvailable(!isAvailable)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold ${
                                isAvailable
                                    ? "bg-green-50 text-green-700"
                                    : "bg-red-50 text-red-700"
                            }`}
                        >
                            <span
                                className={`w-2.5 h-2.5 rounded-full ${
                                    isAvailable ? "bg-green-500" : "bg-red-500"
                                }`}
                            />
                            {isAvailable ? "Available" : "Unavailable"}
                        </button>
                    </section>

                    {/* Publish status */}
                    {isPublished && (
                        <p className="text-sm text-green-700 font-medium">
                            Your profile is published and visible to other players.
                        </p>
                    )}

                    {message && (
                        <p className="text-sm text-center text-gray-700">
                            {message}
                        </p>
                    )}

                    {/* Actions */}
                    <div className="flex flex-col sm:flex-row gap-3 pt-2">
                        <button
                            type="button"
                            onClick={() => saveProfile(false)}
                            disabled={saving || uploading}
                            className="flex-1 border border-gray-300 rounded-full py-3 font-semibold hover:bg-gray-50 disabled:opacity-50"
                        >
                            {saving ? "Saving..." : "Save Profile"}
                        </button>

                        <button
                            type="button"
                            onClick={() => saveProfile(true)}
                            disabled={saving || uploading}
                            className="flex-1 bg-green-600 text-white rounded-full py-3 font-semibold hover:bg-green-700 disabled:opacity-50"
                        >
                            {saving
                                ? "Saving..."
                                : isPublished
                                    ? "Update Published Profile"
                                    : "Publish Profile"}
                        </button>
                    </div>
                </div>
            </div>
        </main>
    );
}
