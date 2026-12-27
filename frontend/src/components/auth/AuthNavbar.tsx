
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { authGet } from "@/lib/api";

interface InvitationsResponse {
    success: boolean;
    invitations: {
        id: string;
        status: string;
    }[];
}

export default function AuthNavbar() {
    const { user, loading, logout } = useAuth();
    const router = useRouter();

    const [menuOpen, setMenuOpen] = useState(false);
    const [pendingInvitations, setPendingInvitations] = useState(0);

    // Fetch pending invitation count every 30 seconds
    useEffect(() => {
        if (!user) {
            setPendingInvitations(0);
            return;
        }

        let cancelled = false;

        const fetchNotifications = async () => {
            try {
                const response = await authGet<InvitationsResponse>(
                    "/games/invitations"
                );

                if (!cancelled) {
                    const pending = response.invitations.filter(
                        (invitation) => invitation.status === "PENDING"
                    );

                    setPendingInvitations(pending.length);
                }
            } catch (error) {
                console.error("Could not load notifications:", error);
            }
        };

        fetchNotifications();

        const interval = setInterval(fetchNotifications, 30000);

        return () => {
            cancelled = true;
            clearInterval(interval);
        };
    }, [user]);

    const handleLogout = async () => {
        try {
            await logout();
            setMenuOpen(false);
            router.refresh();
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    const initials = user?.name
        ? user.name
            .split(" ")
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()
        : "";

    return (
        <header className="max-w-7xl mx-auto px-6 py-4">
            <nav className="bg-white border border-gray-200 rounded-full px-6 py-3 flex items-center justify-between shadow-sm">

                {/* Logo */}
                <Link href="/" className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-full bg-black flex items-center justify-center text-white font-bold">
                        T
                    </div>
                    <span className="text-xl font-bold text-gray-900">
                        Turfon<span className="text-green-500">.</span>
                    </span>
                </Link>

                {/* Main navigation */}
                <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-600">
                    <Link href="/turfs" className="hover:text-green-600">
                        Find Turfs
                    </Link>
                    <Link href="/games" className="hover:text-green-600">
                        Games
                    </Link>
                    <Link href="/tournaments" className="hover:text-green-600">
                        Tournaments
                    </Link>
                    <Link href="/bookings" className="hover:text-green-600">
                        Bookings
                    </Link>
                </div>

                {/* Account navigation */}
                <div className="flex items-center gap-3">
                    {loading ? (
                        <span className="text-sm text-gray-400">
                            Loading...
                        </span>
                    ) : user ? (
                        <>
                            {/* Notification bell */}
                            <Link
                                href="/my-activity?tab=invitations"
                                aria-label="My invitations"
                                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 text-gray-700 hover:bg-gray-50"
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                                    <path d="M10 21h4" />
                                </svg>

                                {pendingInvitations > 0 && (
                                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white">
                                        {pendingInvitations > 99
                                            ? "99+"
                                            : pendingInvitations}
                                    </span>
                                )}
                            </Link>

                            {/* Account dropdown */}
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setMenuOpen(!menuOpen)}
                                    className="flex items-center gap-2 rounded-full border border-gray-200 py-1.5 pl-1.5 pr-3 hover:bg-gray-50"
                                >
                                    <div className="w-9 h-9 rounded-full bg-green-600 text-white flex items-center justify-center text-sm font-bold">
                                        {initials}
                                    </div>

                                    <span className="hidden sm:block text-sm font-semibold text-gray-800">
                                        {user.name}
                                    </span>

                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="16"
                                        height="16"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        className={`transition-transform ${
                                            menuOpen ? "rotate-180" : ""
                                        }`}
                                    >
                                        <path d="m6 9 6 6 6-6" />
                                    </svg>
                                </button>

                                {menuOpen && (
                                    <div className="absolute right-0 top-full z-50 mt-3 w-56 rounded-xl border border-gray-200 bg-white py-2 shadow-lg">

                                        <Link
                                            href="/player-profile"
                                            onClick={() => setMenuOpen(false)}
                                            className="block px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                        >
                                            My Profile
                                        </Link>

                                        <Link
                                            href="/my-activity?tab=invitations"
                                            onClick={() => setMenuOpen(false)}
                                            className="flex items-center justify-between px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                        >
                                            My Invitations

                                            {pendingInvitations > 0 && (
                                                <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-600">
                                                    {pendingInvitations}
                                                </span>
                                            )}
                                        </Link>

                                        <Link
                                            href="/my-activity?tab=joined"
                                            onClick={() => setMenuOpen(false)}
                                            className="block px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                        >
                                            My Joined Games
                                        </Link>

                                        <div className="my-1 border-t border-gray-100" />

                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            className="w-full px-4 py-3 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                                        >
                                            Logout
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <>
                            {/* Logged-out navigation */}
                            <Link
                                href="/login"
                                className="text-sm font-semibold text-gray-700 hover:text-green-600"
                            >
                                Login
                            </Link>

                            <Link
                                href="/register"
                                className="bg-green-600 hover:bg-green-700 text-white text-sm font-semibold px-5 py-2.5 rounded-full transition"
                            >
                                Register
                            </Link>
                        </>
                    )}
                </div>
            </nav>
        </header>
    );
}
