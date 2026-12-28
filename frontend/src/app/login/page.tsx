
"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authSend } from "@/lib/api";

export default function LoginPage() {
    const router = useRouter();
    const { refreshUser } = useAuth();

    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        try {
            setLoading(true);

            await authSend("/api/v1/auth/login", {
                identifier,
                password,
            });

            await refreshUser();
            router.push("/");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Login failed."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen flex items-center justify-center px-4 py-10 bg-gradient-to-br from-slate-100 via-white to-green-50">
            <div className="w-full max-w-md rounded-3xl border border-green-100 bg-white/80 p-8 shadow-xl shadow-green-100/60 backdrop-blur-md">

                <Link
                    href="/"
                    className="text-sm text-gray-500 hover:text-black"
                >
                    ← Back to Home
                </Link>

                <div className="text-center mt-8 mb-8">
                    <h1 className="text-4xl font-bold tracking-tight text-black">
                        Turfon<span className="text-green-500">.</span>
                    </h1>

                    <h2 className="mt-4 text-2xl font-semibold text-gray-900">
                        Sign in as a Player
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                        Welcome back! Enter your account details.
                    </p>
                </div>

                <form onSubmit={handleLogin} className="space-y-5">

                    <input
                        type="text"
                        placeholder="Email or Phone Number"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        required
                        className="w-full rounded-full border border-green-200 bg-white px-5 py-3 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="w-full rounded-full border border-green-200 bg-white px-5 py-3 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                    />

                    {error && (
                        <p className="text-sm text-red-600 text-center">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-full bg-black py-3 font-semibold text-white transition hover:bg-gray-800 disabled:opacity-50"
                    >
                        {loading ? "Logging in..." : "Login"}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-gray-600">
                    Don&apos;t have an account?{" "}
                    <Link
                        href="/register"
                        className="font-semibold text-green-600 hover:underline"
                    >
                        Register
                    </Link>
                </p>
            </div>
        </main>
    );
}
