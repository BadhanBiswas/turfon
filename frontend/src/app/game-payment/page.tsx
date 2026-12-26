
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { authSend } from "@/lib/api";

type PaymentMethod = "BKASH" | "NAGAD" | "CARD";

type PaymentOutcome = "SUCCESS" | "FAILED" | "CANCELLED";

type GamePaymentSession = {
    id: string;
    transactionId: string;
    gameId: string;
    userId: string;
    invitationId: string | null;
    method: PaymentMethod;
    amount: number;
    currency: string;
    status: string;
    signature: string;
    expiresAt: string;
    gatewayRef: string | null;
};

export default function GamePaymentPage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();

    const [gameId, setGameId] = useState("");
    const [invitationId, setInvitationId] = useState("");

    const [method, setMethod] = useState<PaymentMethod>("BKASH");
    const [session, setSession] = useState<GamePaymentSession | null>(null);

    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    // Read game and invitation IDs from URL
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);

        setGameId(params.get("gameId") || "");
        setInvitationId(params.get("invitationId") || "");
    }, []);

    // Login required
    useEffect(() => {
        if (!authLoading && !user) {
            router.replace("/login");
        }
    }, [authLoading, user, router]);

    // Initiate a game payment session
    const handleInitiatePayment = async () => {
        if (!gameId) {
            setErrorMsg("Game ID is missing.");
            return;
        }

        setLoading(true);
        setErrorMsg("");
        setSuccessMsg("");

        try {
            const payment = await authSend<GamePaymentSession>(
                "/api/v1/game-payments/initiate",
                {
                    gameId,
                    ...(invitationId ? { invitationId } : {}),
                    method
                }
            );

            setSession(payment);
        } catch (error) {
            setErrorMsg(
                error instanceof Error
                    ? error.message
                    : "Could not initiate payment."
            );
        } finally {
            setLoading(false);
        }
    };

    // Verify sandbox payment
    const handlePaymentOutcome = async (outcome: PaymentOutcome) => {
        if (!session) return;

        setLoading(true);
        setErrorMsg("");
        setSuccessMsg("");

        try {
            const payment = await authSend<GamePaymentSession>(
                "/api/v1/game-payments/verify",
                {
                    transactionId: session.transactionId,
                    signature: session.signature,
                    outcome
                }
            );

            if (payment.status === "PAID") {
                setSuccessMsg("Payment successful! You have joined the game.");

                router.push("/my-activity?tab=joined");
                return;
            }

            setSession(null);

            setErrorMsg(
                payment.status === "CANCELLED"
                    ? "Payment cancelled. You have not joined the game."
                    : "Payment failed. You have not joined the game. You can try again."
            );
        } catch (error) {
            setErrorMsg(
                error instanceof Error
                    ? error.message
                    : "Payment verification failed."
            );
        } finally {
            setLoading(false);
        }
    };

    if (authLoading || (!user && !authLoading)) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center text-gray-500">
                Loading...
            </div>
        );
    }

    return (
        <main className="min-h-screen bg-[#f4fbf7] px-4 py-10 text-[#11241b] sm:px-6">

            {/* Header */}
            <header className="mx-auto mb-8 flex max-w-5xl items-center justify-between rounded-full border border-gray-200 bg-white px-6 py-3 shadow-sm">
                <Link href="/games" className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-black font-bold text-white">
                        T
                    </div>
                    <span className="text-xl font-bold text-gray-900">
                        Turfon<span className="text-green-500">.</span>
                    </span>
                </Link>

                <Link
                    href="/games"
                    className="text-sm font-semibold text-gray-600 hover:text-green-600"
                >
                    Back to Games
                </Link>
            </header>

            <div className="mx-auto max-w-5xl">

                {/* Heading */}
                <div className="mb-8">
                    <span className="mb-3 inline-flex rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
                        GAME PARTICIPATION PAYMENT
                    </span>

                    <h1 className="text-3xl font-extrabold text-gray-900">
                        Complete Your Payment
                    </h1>

                    <p className="mt-2 text-sm text-gray-500">
                        Complete payment to confirm your place in the game.
                    </p>
                </div>

                {/* Errors */}
                {errorMsg && (
                    <div className="mb-5 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {errorMsg}

                        <button
                            type="button"
                            onClick={() => setErrorMsg("")}
                            className="font-bold"
                        >
                            ×
                        </button>
                    </div>
                )}

                {successMsg && (
                    <div className="mb-5 rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">
                        {successMsg}
                    </div>
                )}

                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5">

                    {/* Payment section */}
                    <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-3">

                        <div>
                            <h2 className="text-lg font-bold text-gray-900">
                                Payment Method
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Select your preferred payment method.
                            </p>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                            {([
                                {
                                    id: "BKASH",
                                    label: "bKash",
                                    description: "Mobile Wallet"
                                },
                                {
                                    id: "NAGAD",
                                    label: "Nagad",
                                    description: "Mobile Wallet"
                                },
                                {
                                    id: "CARD",
                                    label: "Card",
                                    description: "Visa / Mastercard"
                                }
                            ] as const).map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    disabled={!!session || loading}
                                    onClick={() => setMethod(item.id)}
                                    className={`rounded-xl border p-3 text-left transition ${
                                        method === item.id
                                            ? "border-green-700 bg-[#1b362b] text-white"
                                            : "border-gray-200 bg-gray-50 text-gray-800 hover:border-green-500"
                                    } disabled:cursor-not-allowed disabled:opacity-70`}
                                >
                                    <p className="text-sm font-bold">
                                        {item.label}
                                    </p>

                                    <p className={`mt-1 text-xs ${
                                        method === item.id
                                            ? "text-green-200"
                                            : "text-gray-500"
                                    }`}>
                                        {item.description}
                                    </p>
                                </button>
                            ))}
                        </div>

                        {!session ? (
                            <button
                                type="button"
                                disabled={loading || !gameId}
                                onClick={handleInitiatePayment}
                                className="w-full rounded-xl bg-green-600 py-3.5 text-sm font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                            >
                                {loading
                                    ? "Creating Payment Session..."
                                    : "Proceed to Payment"}
                            </button>
                        ) : (
                            <div className="space-y-4 rounded-xl border-2 border-green-500 bg-green-50 p-4">

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-sm font-bold text-green-800">
                                        PAYMENT SESSION ACTIVE
                                    </span>

                                    <span className="text-xs text-gray-500">
                                        {session.method}
                                    </span>
                                </div>

                                <div className="text-sm text-gray-600">
                                    Transaction ID
                                    <p className="break-all font-mono text-xs text-gray-800">
                                        {session.transactionId}
                                    </p>
                                </div>

                                <div className="flex items-center justify-between border-t border-green-200 pt-3">
                                    <span className="text-sm font-semibold text-gray-700">
                                        Amount to Pay
                                    </span>

                                    <span className="text-xl font-extrabold text-gray-900">
                                        ৳{session.amount.toLocaleString()}
                                    </span>
                                </div>

                                <p className="text-xs text-gray-500">
                                    This is a sandbox checkout. Choose an outcome below to test the payment process.
                                </p>

                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">

                                    <button
                                        type="button"
                                        disabled={loading}
                                        onClick={() => handlePaymentOutcome("SUCCESS")}
                                        className="rounded-lg bg-green-600 py-3 text-xs font-bold text-white hover:bg-green-700 disabled:opacity-50"
                                    >
                                        {loading ? "Processing..." : "Pay Now"}
                                    </button>

                                    <button
                                        type="button"
                                        disabled={loading}
                                        onClick={() => handlePaymentOutcome("FAILED")}
                                        className="rounded-lg bg-amber-500 py-3 text-xs font-bold text-white hover:bg-amber-600 disabled:opacity-50"
                                    >
                                        Simulate Failure
                                    </button>

                                    <button
                                        type="button"
                                        disabled={loading}
                                        onClick={() => handlePaymentOutcome("CANCELLED")}
                                        className="rounded-lg bg-gray-700 py-3 text-xs font-bold text-white hover:bg-gray-800 disabled:opacity-50"
                                    >
                                        Cancel Payment
                                    </button>
                                </div>
                            </div>
                        )}

                        <p className="text-center text-xs text-gray-400">
                            Secure sandbox payment powered by Turfon.
                        </p>
                    </section>

                    {/* Order summary */}
                    <aside className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
                        <h2 className="mb-5 text-lg font-bold text-gray-900">
                            Order Summary
                        </h2>

                        <div className="space-y-4 text-sm">
                            <div>
                                <p className="text-xs text-gray-500">
                                    Game ID
                                </p>
                                <p className="mt-1 break-all font-semibold text-gray-900">
                                    {gameId || "Loading..."}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-gray-500">
                                    Payment method
                                </p>
                                <p className="mt-1 font-semibold text-gray-900">
                                    {session?.method || method}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-gray-500">
                                    Payment status
                                </p>
                                <p className={`mt-1 font-semibold ${
                                    session?.status === "PENDING"
                                        ? "text-amber-600"
                                        : "text-gray-900"
                                }`}>
                                    {session?.status || "Not initiated"}
                                </p>
                            </div>

                            <div className="border-t border-gray-100 pt-4">
                                <p className="text-xs text-gray-500">
                                    Total payable
                                </p>

                                <p className="mt-1 text-2xl font-extrabold text-gray-900">
                                    {session
                                        ? `৳${session.amount.toLocaleString()}`
                                        : "Calculated at checkout"}
                                </p>

                                <p className="mt-1 text-xs text-gray-400">
                                    Amount calculated by the backend.
                                </p>
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </main>
    );
}
