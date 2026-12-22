
"use client";

import { useState } from "react";
import Link from "next/link";
import { authSend } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

export default function RegisterPage() {
    const router = useRouter();
    const { refreshUser } = useAuth();

    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (password.length < 8) {
            setError("Password must be at least 8 characters.");
            return;
        }

        try {
            setLoading(true);

            await authSend("/api/v1/auth/register", {
                name,
                phone,
                email,
                password,
            });

            await refreshUser();
            router.push("/");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Registration failed."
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

                <div className="text-center mt-6 mb-8">
                    <h1 className="text-4xl font-bold tracking-tight text-black">
                        Turfon<span className="text-green-500">.</span>
                    </h1>

                    <h2 className="mt-4 text-2xl font-semibold text-gray-900">
                        Create an Account
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                        Join Turfon and start playing.
                    </p>
                </div>

                <form onSubmit={handleRegister} className="space-y-4">

                    <input
                        type="text"
                        placeholder="Full Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="w-full rounded-full border border-green-200 bg-white px-5 py-3 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                    />

                    <input
                        type="tel"
                        placeholder="Phone Number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                        className="w-full rounded-full border border-green-200 bg-white px-5 py-3 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                    />

                    <input
                        type="email"
                        placeholder="Email Address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="w-full rounded-full border border-green-200 bg-white px-5 py-3 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                    />

                    <input
                        type="password"
                        placeholder="Create Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={8}
                        className="w-full rounded-full border border-green-200 bg-white px-5 py-3 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                    />

                    <input
                        type="password"
                        placeholder="Confirm Password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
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
                        {loading ? "Creating Account..." : "Register"}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-gray-600">
                    Already have an account?{" "}
                    <Link
                        href="/login"
                        className="font-semibold text-green-600 hover:underline"
                    >
                        Login
                    </Link>
                </p>
            </div>
        </main>
    );
}
