
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import GameTabs from "@/features/games/components/GameTabs";
import GameCard from "@/features/games/components/GameCard";
import { useAuth } from "@/contexts/AuthContext";
import { authSend } from "@/lib/api";

type Game = {
    id: string;
    sport: string;
    hostName: string | null;
    hostImage: string | null;
    joinedPlayers: number;
    maxPlayers: number;
    positionsNeeded: string;
    location: string;
    dateTime: string;
    endsAt: string;
    level: string;
    price: number;
};

type Pagination = {
    page: number;
    totalPages: number;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const GAMES_PER_PAGE = 9;

export default function GamesPage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();

    const [activeTab, setActiveTab] = useState<"join" | "players">("join");

    const [games, setGames] = useState<Game[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [sport, setSport] = useState("");
    const [date, setDate] = useState("");
    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    // Fetch games with filters and pagination
    useEffect(() => {
        let cancelled = false;

        async function fetchGames() {
            setLoading(true);
            setError("");

            try {
                const params = new URLSearchParams();

                params.set("page", String(page));
                params.set("limit", String(GAMES_PER_PAGE));

                if (sport) params.set("sport", sport);
                if (date) params.set("date", date);
                if (startTime) params.set("startTime", startTime);
                if (endTime) params.set("endTime", endTime);

                const response = await fetch(
                    `${API_URL}/games?${params.toString()}`,
                    { credentials: "include" }
                );

                if (!response.ok) {
                    throw new Error("Failed to load games.");
                }

                const result = await response.json();

                if (result.success === false) {
                    throw new Error(result.error || "Failed to load games.");
                }

                const payload = result.data ?? result;

                const gameList = Array.isArray(payload)
                    ? payload
                    : payload.games;

                if (!Array.isArray(gameList)) {
                    throw new Error("Invalid games response from server.");
                }

                const pagination = payload.pagination ?? result.pagination;

                if (!cancelled) {
                    setGames(gameList);
                    setTotalPages(
                        Math.max(1, Number(pagination?.totalPages) || 1)
                    );
                }
            } catch (err) {
                if (!cancelled) {
                    console.error(err);
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Could not load games. Please try again."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        fetchGames();

        return () => {
            cancelled = true;
        };
    }, [sport, date, startTime, endTime, page]);

    // Join a game
    async function handleJoin(gameId: string) {
        if (authLoading) return;

        if (!user) {
            alert("Please log in to join a game.");
            router.push("/login");
            return;
        }

        try {
            const data = await authSend<{
                message: string;
                joinedPlayers: number;
                maxPlayers: number;
                price: number;
            }>("/games/join", { gameId });

            setGames((currentGames) =>
                currentGames.map((game) =>
                    game.id === gameId
                        ? {
                            ...game,
                            joinedPlayers: data.joinedPlayers,
                            price: data.price,
                        }
                        : game
                )
            );

            alert(data.message);
        } catch (err) {
            console.error(err);
            alert(
                err instanceof Error
                    ? err.message
                    : "Could not join the game. Please try again."
            );
        }
    }

    // Format game date and time
    function formatDateTime(start: string, end: string) {
        const startDate = new Date(start);
        const endDate = new Date(end);

        const dateText = new Intl.DateTimeFormat("en-US", {
            weekday: "long",
            month: "short",
            day: "numeric",
            timeZone: "Asia/Dhaka",
        }).format(startDate);

        const timeOptions: Intl.DateTimeFormatOptions = {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
            timeZone: "Asia/Dhaka",
        };

        const startText = new Intl.DateTimeFormat(
            "en-GB",
            timeOptions
        ).format(startDate);

        const endText = new Intl.DateTimeFormat(
            "en-GB",
            timeOptions
        ).format(endDate);

        return `${dateText}, ${startText}-${endText}`;
    }

    // Reset filters
    function clearFilters() {
        setSport("");
        setDate("");
        setStartTime("");
        setEndTime("");
        setPage(1);
    }

    return (
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">

            <h1 className="mb-2 text-3xl font-bold">
                Join a Game
            </h1>

            <p className="mb-8 text-gray-500">
                Find a game and join other players.
            </p>

            {/* Tabs and Create Game */}
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                <GameTabs
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                />

                {user ? (
                    <Link
                        href="/games/create"
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-[#55DC2E] px-6 py-3 font-semibold text-black transition hover:bg-[#45c923]"
                    >
                        <span className="text-xl">+</span>
                        Create Game
                    </Link>
                ) : (
                    <Link
                        href="/login"
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-[#55DC2E] px-6 py-3 font-semibold text-black transition hover:bg-[#45c923]"
                    >
                        Log in to Create a Game
                    </Link>
                )}
            </div>

            {activeTab === "join" ? (
                <div className="mt-8">

                    {/* Filters */}
                    <div className="mb-8 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">

                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-gray-900">
                                Filter Games
                            </h2>

                            <button
                                type="button"
                                onClick={clearFilters}
                                className="text-sm font-medium text-gray-500 hover:text-black"
                            >
                                Clear filters
                            </button>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

                            {/* Sport */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Sport
                                </label>

                                <select
                                    value={sport}
                                    onChange={(e) => {
                                        setSport(e.target.value);
                                        setPage(1);
                                    }}
                                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3"
                                >
                                    <option value="">All Sports</option>
                                    <option value="Football">Football</option>
                                    <option value="Futsal">Futsal</option>
                                </select>
                            </div>

                            {/* Date */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Date
                                </label>

                                <input
                                    type="date"
                                    value={date}
                                    onChange={(e) => {
                                        setDate(e.target.value);
                                        setPage(1);
                                    }}
                                    className="w-full rounded-xl border border-gray-200 px-4 py-3"
                                />
                            </div>

                            {/* Start time */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Start Time
                                </label>

                                <input
                                    type="time"
                                    value={startTime}
                                    onChange={(e) => {
                                        setStartTime(e.target.value);
                                        setPage(1);
                                    }}
                                    className="w-full rounded-xl border border-gray-200 px-4 py-3"
                                />
                            </div>

                            {/* End time */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    End Time
                                </label>

                                <input
                                    type="time"
                                    value={endTime}
                                    onChange={(e) => {
                                        setEndTime(e.target.value);
                                        setPage(1);
                                    }}
                                    className="w-full rounded-xl border border-gray-200 px-4 py-3"
                                />
                            </div>

                        </div>
                    </div>

                    {/* Games */}
                    {loading ? (
                        <p className="py-12 text-center text-gray-500">
                            Loading games...
                        </p>
                    ) : error ? (
                        <p className="py-12 text-center text-red-500">
                            {error}
                        </p>
                    ) : games.length === 0 ? (
                        <p className="py-12 text-center text-gray-500">
                            No games match your filters.
                        </p>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

                                {games.map((game) => (
                                    <GameCard
                                        key={game.id}
                                        {...game}
                                        onJoin={handleJoin}
                                        hostName={game.hostName ?? "Unknown host"}
                                        hostImage={game.hostImage ?? undefined}
                                        dateTime={formatDateTime(
                                            game.dateTime,
                                            game.endsAt
                                        )}
                                    />
                                ))}

                            </div>

                            {/* Pagination */}
                            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">

                                <button
                                    type="button"
                                    disabled={page <= 1 || loading}
                                    onClick={() => setPage((current) => current - 1)}
                                    className="rounded-full border border-gray-300 px-5 py-2.5 text-sm font-semibold transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Previous
                                </button>

                                <span className="text-sm font-medium text-gray-600">
                                    Page {page} of {totalPages}
                                </span>

                                <button
                                    type="button"
                                    disabled={page >= totalPages || loading}
                                    onClick={() => setPage((current) => current + 1)}
                                    className="rounded-full border border-gray-300 px-5 py-2.5 text-sm font-semibold transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                </button>

                            </div>
                        </>
                    )}
                </div>
            ) : (
                <div className="mt-8 text-center text-gray-500">
                    Player listings UNDER CONSTRUCTION.
                </div>
            )}
        </main>
    );
}
