
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { authGet, authPatch } from "@/lib/api";

type Invitation = {
    id: string;
    status: string;
    createdAt: string;
    sender: {
        id: string;
        name: string | null;
        image: string | null;
    };
    game: {
        id: string;
        sport: string;
        location: string;
        startsAt: string;
        endsAt: string;
        skillLevel: string;
    };
};

type JoinedGame = {
    id: string;
    sport: string;
    location: string;
    startsAt: string;
    endsAt: string;
    skillLevel: string;
    maxPlayers: number;
    joinedPlayers: number;
    hostName: string | null;
    hostImage: string | null;
    price: number;
    joinedAt: string;
};

type InvitationsResponse = {
    success: boolean;
    invitations: Invitation[];
};

type JoinedGamesResponse = {
    success: boolean;
    games: JoinedGame[];
};

type ActivityTab = "invitations" | "joined";

export default function MyActivityPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();

    const [activeTab, setActiveTab] = useState<ActivityTab>("invitations");

    const [invitations, setInvitations] = useState<Invitation[]>([]);
    const [invitationsLoading, setInvitationsLoading] = useState(false);
    const [invitationsError, setInvitationsError] = useState("");

    const [joinedGames, setJoinedGames] = useState<JoinedGame[]>([]);
    const [joinedLoading, setJoinedLoading] = useState(false);
    const [joinedError, setJoinedError] = useState("");

    const [respondingId, setRespondingId] = useState("");
    const [actionError, setActionError] = useState("");

    // Check login
    useEffect(() => {
        if (!authLoading && !user) {
            router.replace("/login");
        }
    }, [authLoading, user, router]);

    // Read selected tab from URL
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const tab = params.get("tab");

        if (tab === "joined" || tab === "invitations") {
            setActiveTab(tab);
        }
    }, []);

    // Change tabs
    const changeTab = (tab: ActivityTab) => {
        setActiveTab(tab);
        setActionError("");
        router.replace(`/my-activity?tab=${tab}`);
    };

    // Fetch received invitations
    useEffect(() => {
        if (!user) return;

        let cancelled = false;

        const fetchInvitations = async () => {
            setInvitationsLoading(true);
            setInvitationsError("");

            try {
                const response = await authGet<InvitationsResponse>(
                    "/games/invitations"
                );

                if (!cancelled) {
                    setInvitations(
                        Array.isArray(response.invitations)
                            ? response.invitations
                            : []
                    );
                }
            } catch (error) {
                if (!cancelled) {
                    setInvitationsError(
                        error instanceof Error
                            ? error.message
                            : "Could not load invitations."
                    );
                }
            } finally {
                if (!cancelled) {
                    setInvitationsLoading(false);
                }
            }
        };

        fetchInvitations();

        return () => {
            cancelled = true;
        };
    }, [user]);

    // Fetch joined games
    useEffect(() => {
        if (!user || activeTab !== "joined") return;

        let cancelled = false;

        const fetchJoinedGames = async () => {
            setJoinedLoading(true);
            setJoinedError("");

            try {
                const response = await authGet<JoinedGamesResponse>(
                    "/games/my-joined-games"
                );

                if (!cancelled) {
                    setJoinedGames(
                        Array.isArray(response.games)
                            ? response.games
                            : []
                    );
                }
            } catch (error) {
                if (!cancelled) {
                    setJoinedError(
                        error instanceof Error
                            ? error.message
                            : "Could not load your joined games."
                    );
                }
            } finally {
                if (!cancelled) {
                    setJoinedLoading(false);
                }
            }
        };

        fetchJoinedGames();

        return () => {
            cancelled = true;
        };
    }, [user, activeTab]);

    // Accept or reject an invitation
    const respondToInvitation = async (
        invitationId: string,
        status: "ACCEPTED" | "REJECTED"
    ) => {
        // Accepting redirects to game payment
        if (status === "ACCEPTED") {
            const invitation = invitations.find(
                (item) => item.id === invitationId
            );

            if (!invitation) {
                setActionError("Invitation not found.");
                return;
            }

            router.push(
                `/game-payment?gameId=${encodeURIComponent(
                    invitation.game.id
                )}&invitationId=${encodeURIComponent(invitation.id)}`
            );

            return;
        }

        // Rejecting an invitation
        setRespondingId(invitationId);
        setActionError("");

        try {
            await authPatch(
                `/games/invitations/${invitationId}`,
                { status: "REJECTED" }
            );

            setInvitations((current) =>
                current.map((invitation) =>
                    invitation.id === invitationId
                        ? { ...invitation, status: "REJECTED" }
                        : invitation
                )
            );
        } catch (error) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : "Could not reject the invitation."
            );
        } finally {
            setRespondingId("");
        }
    };

    // Format date and time in Bangladesh time
    const formatDateTime = (startsAt: string, endsAt: string) => {
        const start = new Date(startsAt);
        const end = new Date(endsAt);

        const dateText = new Intl.DateTimeFormat("en-US", {
            weekday: "long",
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "Asia/Dhaka",
        }).format(start);

        const timeOptions: Intl.DateTimeFormatOptions = {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
            timeZone: "Asia/Dhaka",
        };

        const startText = new Intl.DateTimeFormat(
            "en-US",
            timeOptions
        ).format(start);

        const endText = new Intl.DateTimeFormat(
            "en-US",
            timeOptions
        ).format(end);

        return `${dateText} · ${startText} - ${endText}`;
    };

    const pendingCount = invitations.filter(
        (invitation) => invitation.status === "PENDING"
    ).length;

    if (authLoading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center text-gray-500">
                Loading...
            </div>
        );
    }

    if (!user) return null;

    return (
        <main className="mx-auto min-h-screen max-w-6xl px-4 py-10 sm:px-6">

            {/* Page heading */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">
                    My Activity
                </h1>

                <p className="mt-2 text-gray-500">
                    Manage your game invitations and joined games.
                </p>
            </div>

            {/* Tabs */}
            <div className="mb-8 flex gap-6 border-b border-gray-200">
                <button
                    type="button"
                    onClick={() => changeTab("invitations")}
                    className={`relative flex items-center gap-2 pb-4 text-sm font-semibold transition ${
                        activeTab === "invitations"
                            ? "border-b-2 border-green-600 text-green-700"
                            : "text-gray-500 hover:text-gray-900"
                    }`}
                >
                    My Invitations

                    {pendingCount > 0 && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-600">
                            {pendingCount}
                        </span>
                    )}
                </button>

                <button
                    type="button"
                    onClick={() => changeTab("joined")}
                    className={`pb-4 text-sm font-semibold transition ${
                        activeTab === "joined"
                            ? "border-b-2 border-green-600 text-green-700"
                            : "text-gray-500 hover:text-gray-900"
                    }`}
                >
                    My Joined Games
                </button>
            </div>

            {/* Invitations tab */}
            {activeTab === "invitations" && (
                <section>
                    <div className="mb-6 flex items-center justify-between">
                        <h2 className="text-xl font-bold text-gray-900">
                            Received Invitations
                        </h2>

                        <span className="text-sm text-gray-500">
                            {pendingCount} pending
                        </span>
                    </div>

                    {actionError && (
                        <p className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">
                            {actionError}
                        </p>
                    )}

                    {invitationsLoading ? (
                        <p className="py-12 text-center text-gray-500">
                            Loading invitations...
                        </p>
                    ) : invitationsError ? (
                        <p className="py-12 text-center text-red-500">
                            {invitationsError}
                        </p>
                    ) : invitations.length === 0 ? (
                        <div className="rounded-2xl border border-gray-200 bg-white py-16 text-center">
                            <h3 className="text-lg font-semibold text-gray-800">
                                No invitations yet
                            </h3>

                            <p className="mt-2 text-sm text-gray-500">
                                When someone invites you to a game, it will appear here.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                            {invitations.map((invitation) => (
                                <div
                                    key={invitation.id}
                                    className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                                >
                                    {/* Sender */}
                                    <div className="mb-5 flex items-center gap-3">
                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100">
                                            {invitation.sender.image ? (
                                                <img
                                                    src={invitation.sender.image}
                                                    alt={invitation.sender.name || "Player"}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <span className="text-lg font-bold text-gray-500">
                                                    {(invitation.sender.name || "P")
                                                        .charAt(0)
                                                        .toUpperCase()}
                                                </span>
                                            )}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="font-semibold text-gray-900">
                                                {invitation.sender.name || "Player"}
                                            </p>

                                            <p className="text-sm text-gray-500">
                                                Invited you to a game
                                            </p>
                                        </div>

                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                invitation.status === "PENDING"
                                                    ? "bg-yellow-50 text-yellow-700"
                                                    : invitation.status === "ACCEPTED"
                                                        ? "bg-green-50 text-green-700"
                                                        : "bg-red-50 text-red-600"
                                            }`}
                                        >
                                            {invitation.status}
                                        </span>
                                    </div>

                                    {/* Game details */}
                                    <div className="space-y-3 rounded-xl bg-gray-50 p-4">
                                        <h3 className="font-bold text-gray-900">
                                            {invitation.game.sport}
                                        </h3>

                                        <p className="text-sm text-gray-700">
                                            {invitation.game.location}
                                        </p>

                                        <p className="text-sm text-gray-700">
                                            {formatDateTime(
                                                invitation.game.startsAt,
                                                invitation.game.endsAt
                                            )}
                                        </p>

                                        <p className="text-sm text-gray-700">
                                            Skill level: {invitation.game.skillLevel}
                                        </p>
                                    </div>

                                    {/* Actions */}
                                    {invitation.status === "PENDING" && (
                                        <div className="mt-5 flex gap-3">
                                            <button
                                                type="button"
                                                disabled={respondingId === invitation.id}
                                                onClick={() =>
                                                    respondToInvitation(
                                                        invitation.id,
                                                        "ACCEPTED"
                                                    )
                                                }
                                                className="flex-1 rounded-full bg-green-600 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                                            >
                                                Accept
                                            </button>

                                            <button
                                                type="button"
                                                disabled={respondingId === invitation.id}
                                                onClick={() =>
                                                    respondToInvitation(
                                                        invitation.id,
                                                        "REJECTED"
                                                    )
                                                }
                                                className="flex-1 rounded-full border border-gray-300 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                            >
                                                {respondingId === invitation.id
                                                    ? "Please wait..."
                                                    : "Reject"}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {/* Joined games tab */}
            {activeTab === "joined" && (
                <section>
                    <div className="mb-6">
                        <h2 className="text-xl font-bold text-gray-900">
                            Games I&apos;ve Joined
                        </h2>
                    </div>

                    {joinedLoading ? (
                        <p className="py-12 text-center text-gray-500">
                            Loading your games...
                        </p>
                    ) : joinedError ? (
                        <p className="py-12 text-center text-red-500">
                            {joinedError}
                        </p>
                    ) : joinedGames.length === 0 ? (
                        <div className="rounded-2xl border border-gray-200 bg-white py-16 text-center">
                            <h3 className="text-lg font-semibold text-gray-800">
                                You haven&apos;t joined any games yet
                            </h3>

                            <p className="mt-2 text-sm text-gray-500">
                                Find a game and join other players.
                            </p>

                            <Link
                                href="/games"
                                className="mt-5 inline-flex rounded-full bg-green-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
                            >
                                Explore Games
                            </Link>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                            {joinedGames.map((game) => (
                                <div
                                    key={game.id}
                                    className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                                >
                                    <div className="mb-4 flex items-center justify-between">
                                        <h3 className="text-lg font-bold text-gray-900">
                                            {game.sport}
                                        </h3>

                                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                                            Joined
                                        </span>
                                    </div>

                                    <div className="space-y-3 text-sm text-gray-700">
                                        <p>{game.location}</p>

                                        <p>
                                            {formatDateTime(
                                                game.startsAt,
                                                game.endsAt
                                            )}
                                        </p>

                                        <p>
                                            Hosted by {game.hostName || "Unknown host"}
                                        </p>

                                        <p>
                                            Skill level: {game.skillLevel}
                                        </p>

                                        <p>
                                            Players: {game.joinedPlayers}/{game.maxPlayers}
                                        </p>

                                        <p className="font-semibold text-gray-900">
                                            BDT {game.price}/- per person
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}
        </main>
    );
}
