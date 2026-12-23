
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

export default function AuthNavbar() {
    const { user, loading, logout } = useAuth();
    const router = useRouter();

    const handleLogout = async () => {
        try {
            await logout();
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
                <Link href="/" className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-full bg-black flex items-center justify-center text-white font-bold">
                        T
                    </div>
                    <span className="text-xl font-bold text-gray-900">
                        Turfon<span className="text-green-500">.</span>
                    </span>
                </Link>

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

                <div className="flex items-center gap-3">
                    {loading ? (
                        <span className="text-sm text-gray-400">
                            Loading...
                        </span>
                    ) : user ? (
                        <>
                            <div className="w-9 h-9 rounded-full bg-green-600 text-white flex items-center justify-center text-sm font-bold">
                                {initials}
                            </div>
                            <span className="hidden sm:block text-sm font-semibold text-gray-800">
                                {user.name}
                            </span>
                            <Link
                                href="/player-profile"
                                className="text-sm font-semibold text-green-600 hover:text-green-700"
                            >
                                My Profile
                            </Link>
                            <button
                                onClick={handleLogout}
                                className="text-sm font-semibold text-red-600 hover:text-red-700"
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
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
