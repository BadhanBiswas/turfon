
"use client";
import AIAssistedPlayerFinder from "@/features/games/components/AIAssistedPlayerFinder";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import GameTabs from "@/features/games/components/GameTabs";
import GameCard from "@/features/games/components/GameCard";
import PlayerCard from "@/features/games/components/PlayerCard";
import { useAuth } from "@/contexts/AuthContext";
import { authGet, authSend } from "@/lib/api";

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

type HostedGame = {
    id: string;
    sport: string;
    location: string;
    startsAt: string;
    endsAt: string;
    joinedPlayers: number;
    maxPlayers: number;
};

type PlayersResponse = {
    success: boolean;
    profiles: PlayerProfile[];
};

type HostedGamesResponse = {
    success: boolean;
    games: HostedGame[];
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

    const [players, setPlayers] = useState<PlayerProfile[]>([]);
    const [playersLoading, setPlayersLoading] = useState(false);
    const [playersError, setPlayersError] = useState("");
    const [aiPlayers, setAiPlayers] = useState<PlayerProfile[] | null>(null);

    const displayedPlayers = aiPlayers ?? players;
    const [hostedGames, setHostedGames] = useState<HostedGame[]>([]);
    const [hostedGamesLoading, setHostedGamesLoading] = useState(false);

    const [selectedPlayer, setSelectedPlayer] = useState<PlayerProfile | null>(null);
    const [selectedGameId, setSelectedGameId] = useState("");
    const [inviteModalOpen, setInviteModalOpen] = useState(false);
    const [inviteSending, setInviteSending] = useState(false);
    const [inviteError, setInviteError] = useState("");
    const [inviteSuccess, setInviteSuccess] = useState("");

    const [sport, setSport] = useState("");
    const [date, setDate] = useState("");
    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    // Open the Players tab when redirected with ?tab=players
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);

        if (params.get("tab") === "players") {
            setActiveTab("players");
        }
    }, []);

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

    // Fetch published player profiles
    useEffect(() => {
        if (activeTab !== "players") return;

        if (!user) {
            setPlayers([]);
            setPlayersLoading(false);
            return;
        }

        let cancelled = false;

        async function fetchPlayers() {
            setPlayersLoading(true);
            setPlayersError("");

            try {
                const response = await authGet<PlayersResponse>(
                    "/api/v1/player-profiles/discover"
                );

                if (!cancelled) {
                    setPlayers(
                        Array.isArray(response.profiles)
                            ? response.profiles
                            : []
                    );
                }
            } catch (err) {
                if (!cancelled) {
                    console.error(err);
                    setPlayersError(
                        err instanceof Error
                            ? err.message
                            : "Could not load players. Please try again."
                    );
                }
            } finally {
                if (!cancelled) {
                    setPlayersLoading(false);
                }
            }
        }

        fetchPlayers();

        return () => {
            cancelled = true;
        };
    }, [activeTab, user]);

    // Join a game
    // Join a game through payment checkout
    function handleJoin(gameId: string) {
        if (authLoading) return;

        if (!user) {
            alert("Please log in to join a game.");
            router.push("/login");
            return;
        }

        router.push(
            `/game-payment?gameId=${encodeURIComponent(gameId)}`
        );

    }
    // Open invitation modal and load my upcoming games
    async function handleOpenInvite(playerId: string) {
        if (authLoading) return;

        if (!user) {
            router.push("/login");
            return;
        }

        const player = players.find(
            (item) => item.user.id === playerId
        );

        if (!player) return;

        setSelectedPlayer(player);
        setSelectedGameId("");
        setInviteError("");
        setInviteSuccess("");
        setHostedGames([]);
        setInviteModalOpen(true);
        setHostedGamesLoading(true);

        try {
            const response = await authGet<HostedGamesResponse>(
                "/games/my-hosted-games"
            );

            setHostedGames(
                Array.isArray(response.games)
                    ? response.games
                    : []
            );
        } catch (err) {
            setInviteError(
                err instanceof Error
                    ? err.message
                    : "Could not load your games."
            );
        } finally {
            setHostedGamesLoading(false);
        }
    }

    // Send invitation to selected player
    async function handleSendInvitation() {
        if (!selectedPlayer || !selectedGameId) {
            setInviteError("Please select a game first.");
            return;
        }

        setInviteSending(true);
        setInviteError("");
        setInviteSuccess("");

        try {
            const response = await authSend<{
                success: boolean;
                message: string;
            }>("/games/invite", {
                gameId: selectedGameId,
                receiverId: selectedPlayer.user.id
            });

            setInviteSuccess(
                response.message || "Invitation sent successfully!"
            );
        } catch (err) {
            setInviteError(
                err instanceof Error
                    ? err.message
                    : "Could not send invitation."
            );
        } finally {
            setInviteSending(false);
        }
    }

    // Close invitation modal
    function closeInviteModal() {
        setInviteModalOpen(false);
        setSelectedPlayer(null);
        setSelectedGameId("");
        setInviteError("");
        setInviteSuccess("");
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
                {activeTab === "join" ? "Join a Game" : "Find Players"}
            </h1>

            <p className="mb-8 text-gray-500">
                {activeTab === "join"
                    ? "Find a game and join other players."
                    : "Discover players and find your next teammates."}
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
                <div className="mt-8">

                    {!user && !authLoading ? (
                        <div className="py-12 text-center">
                            <p className="mb-4 text-gray-500">
                                Please log in to discover other players.
                            </p>
                            <Link
                                href="/login"
                                className="inline-flex rounded-full bg-[#202020] px-6 py-3 font-semibold text-[#55DC2E] hover:bg-black"
                            >
                                Log in
                            </Link>
                        </div>
                    ) : playersLoading || authLoading ? (
                        <p className="py-12 text-center text-gray-500">
                            Loading players...
                        </p>
                    ) : playersError ? (
                        <p className="py-12 text-center text-red-500">
                            {playersError}
                        </p>
                    ) : displayedPlayers.length === 0 ? (
                        <p className="py-12 text-center text-gray-500">
                            {aiPlayers !== null
                                ? "No players matched your AI search. Try another description."
                                : "No published player profiles yet."}
                        </p>
                    ) : (
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                            {displayedPlayers.map((player) => (
                                <PlayerCard
                                    key={player.id}
                                    id={player.user.id}
                                    name={player.user.name ?? "Player"}
                                    image={player.user.image}
                                    ageRange={player.ageRange}
                                    preferredSport={player.preferredSport}
                                    positions={player.positions}
                                    skillLevel={player.skillLevel}
                                    isAvailable={player.isAvailable}
                                    onInvite={handleOpenInvite}
                                />
                            ))}
                        </div>
                    )}
                </div>
            )}
            {/* AI Assisted Player Finder */}
            {activeTab === "players" && user && (
                <>
                    {/* Prevent the floating dock from covering player cards */}
                    <div className="h-40" aria-hidden="true" />

                    <AIAssistedPlayerFinder
                        onResults={setAiPlayers}
                        onClear={() => setAiPlayers(null)}
                    />
                </>
            )}
            {/* Invitation modal */}
            {inviteModalOpen && selectedPlayer && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="invite-title"
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <div className="mb-5 flex items-center justify-between">
                            <h2
                                id="invite-title"
                                className="text-xl font-bold text-gray-900"
                            >
                                Invite Player
                            </h2>

                            <button
                                type="button"
                                onClick={closeInviteModal}
                                className="text-2xl text-gray-400 hover:text-black"
                                aria-label="Close invitation window"
                            >
                                &times;
                            </button>
                        </div>

                        <p className="mb-5 text-sm text-gray-600">
                            Select one of your upcoming games to invite{" "}
                            <span className="font-semibold text-gray-900">
                                {selectedPlayer.user.name ?? "this player"}
                            </span>
                            .
                        </p>

                        {hostedGamesLoading ? (
                            <p className="py-6 text-center text-gray-500">
                                Loading your games...
                            </p>
                        ) : hostedGames.length === 0 && !inviteError ? (
                            <div className="rounded-xl bg-gray-50 p-5 text-center">
                                <p className="mb-4 text-sm text-gray-600">
                                    You don&apos;t have any upcoming hosted games with available spaces.
                                </p>

                                <Link
                                    href="/games/create"
                                    onClick={closeInviteModal}
                                    className="inline-flex rounded-full bg-[#55DC2E] px-5 py-2.5 text-sm font-semibold text-black hover:bg-[#45c923]"
                                >
                                    Create a Game
                                </Link>
                            </div>
                        ) : (
                            <>
                                {hostedGames.length > 0 && (
                                    <div>
                                        <label
                                            htmlFor="invite-game"
                                            className="mb-2 block text-sm font-semibold text-gray-700"
                                        >
                                            Choose a game
                                        </label>

                                        <select
                                            id="invite-game"
                                            value={selectedGameId}
                                            onChange={(e) => setSelectedGameId(e.target.value)}
                                            disabled={inviteSending || Boolean(inviteSuccess)}
                                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-green-500"
                                        >
                                            <option value="">
                                                Select your game
                                            </option>

                                            {hostedGames.map((game) => (
                                                <option key={game.id} value={game.id}>
                                                    {game.sport} - {game.location} -{" "}
                                                    {formatDateTime(game.startsAt, game.endsAt)}{" "}
                                                    ({game.joinedPlayers}/{game.maxPlayers})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                            </>
                        )}

                        {inviteError && (
                            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                                {inviteError}
                            </p>
                        )}

                        {inviteSuccess && (
                            <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                                {inviteSuccess}
                            </p>
                        )}

                        <div className="mt-6 flex gap-3">
                            <button
                                type="button"
                                onClick={closeInviteModal}
                                className="flex-1 rounded-full border border-gray-300 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                            >
                                {inviteSuccess ? "Done" : "Cancel"}
                            </button>

                            {!inviteSuccess && hostedGames.length > 0 && (
                                <button
                                    type="button"
                                    onClick={handleSendInvitation}
                                    disabled={!selectedGameId || inviteSending || hostedGamesLoading}
                                    className="flex-1 rounded-full bg-[#202020] py-3 text-sm font-semibold text-[#55DC2E] hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {inviteSending ? "Sending..." : "Send Invitation"}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
