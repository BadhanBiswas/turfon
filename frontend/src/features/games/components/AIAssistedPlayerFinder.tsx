
"use client";

import { useState, type FormEvent } from "react";
import { authSend } from "@/lib/api";

type PlayerProfile = {
    id: string;
    ageRange: string;
    preferredSport: string;
    positions: string[];
    skillLevel: string;
    isAvailable: boolean;
    isPublished: boolean;
    user: {
        id: string;
        name: string | null;
        image: string | null;
    };
};

type AISearchResponse = {
    filters: {
        sport: string;
        skillLevel: string;
        positions: string[];
        ageRange: string;
        availableOnly: boolean;
        limit: number;
    };
    total: number;
    profiles: PlayerProfile[];
};

type AIAssistedPlayerFinderProps = {
    onResults: (profiles: PlayerProfile[]) => void;
    onClear: () => void;
};

const suggestions = [
    "Find available Futsal defenders",
    "Advanced Football forwards",
    "Beginner Badminton players"
];

export default function AIAssistedPlayerFinder({
    onResults,
    onClear
}: AIAssistedPlayerFinderProps) {
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [hasResults, setHasResults] = useState(false);
    const [resultCount, setResultCount] = useState(0);

    const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (query.trim().length < 3) {
            setError("Please enter at least 3 characters.");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const response = await authSend<AISearchResponse>(
                "/api/v1/ai-player-finder/search",
                {
                    query: query.trim()
                }
            );

            onResults(response.profiles);
            setResultCount(response.total);
            setHasResults(true);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "AI search failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleClear = () => {
        setQuery("");
        setError("");
        setHasResults(false);
        setResultCount(0);
        onClear();
    };

    return (
        <div className="fixed inset-x-0 bottom-4 z-40 px-3 sm:px-5">
            <div className="mx-auto max-w-4xl rounded-2xl border border-[#dce8d8] bg-white p-3 shadow-[0_8px_35px_rgba(0,0,0,0.12)] sm:p-4">

                {/* Heading */}
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#202020]">
                            <span className="mr-1 text-[#55DC2E]">✦</span>
                            AI Assisted Player Finder
                        </span>

                        <span className="rounded-full bg-[#effbe9] px-2 py-0.5 text-[10px] font-bold text-green-700">
                            AI POWERED
                        </span>
                    </div>

                    {hasResults && (
                        <button
                            type="button"
                            onClick={handleClear}
                            className="text-xs font-semibold text-gray-500 transition hover:text-green-700"
                        >
                            Show all players
                        </button>
                    )}
                </div>

                {/* Suggested searches */}
                <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
                    {suggestions.map((suggestion) => (
                        <button
                            key={suggestion}
                            type="button"
                            disabled={loading}
                            onClick={() => {
                                setQuery(suggestion);
                                setError("");
                            }}
                            className="shrink-0 rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:border-[#55DC2E] hover:bg-[#f5fff1] hover:text-gray-900 disabled:opacity-50"
                        >
                            {suggestion}
                        </button>
                    ))}
                </div>

                {/* Search input */}
                <form onSubmit={handleSearch}>
                    <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-1.5 transition focus-within:border-[#55DC2E] focus-within:bg-white">
                        <input
                            type="text"
                            value={query}
                            onChange={(event) => {
                                setQuery(event.target.value);
                                setError("");
                            }}
                            placeholder="Describe the players you're looking for..."
                            maxLength={250}
                            disabled={loading}
                            className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-gray-800 outline-none placeholder:text-gray-400 disabled:opacity-60"
                        />

                        <button
                            type="submit"
                            disabled={loading || query.trim().length < 3}
                            className="shrink-0 rounded-lg bg-[#202020] px-4 py-2.5 text-xs font-bold text-[#55DC2E] transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {loading ? "Searching..." : "Search"}
                        </button>
                    </div>
                </form>

                {/* Search status */}
                {error && (
                    <p className="mt-2 text-xs text-red-600">
                        {error}
                    </p>
                )}

                {hasResults && !error && (
                    <p className="mt-2 text-xs text-gray-500">
                        AI found {resultCount} matching {resultCount === 1 ? "player" : "players"}.
                    </p>
                )}

                {!hasResults && !error && (
                    <p className="mt-2 text-center text-[10px] text-gray-400">
                        Describe your ideal teammates in your own words.
                    </p>
                )}
            </div>
        </div>
    );
}
