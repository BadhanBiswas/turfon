"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface BookingItem {
  id: string;
  bookerName: string;
  contactPhone: string;
  date: string;
  startTime: string;
  endTime: string;
  matchType: string;
  totalPayable: number;
  status: string;
  turf?: {
    id: string;
    name: string;
    location: string;
    sport: string;
  };
}

interface PaymentRecord {
  id: string;
  transactionId: string;
  bookingId: string;
  provider: string;
  method: "BKASH" | "NAGAD" | "CARD";
  amount: number;
  currency: string;
  status: "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "REFUNDED";
  gatewayRef: string | null;
  signature: string;
  paidAt: string | null;
  createdAt: string;
  booking?: BookingItem;
}

export default function PaymentCheckout() {
  const searchParams = useSearchParams();
  const initialBookingId = searchParams.get("bookingId");

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [selectedBookingId, setSelectedBookingId] = useState<string>("");
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  const [method, setMethod] = useState<"BKASH" | "NAGAD" | "CARD">("BKASH");
  const [activeSession, setActiveSession] = useState<PaymentRecord | null>(null);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [bookingsRes, paymentsRes] = await Promise.all([
        fetch(`${API_URL}/api/v1/bookings`),
        fetch(`${API_URL}/api/v1/payments`),
      ]);

      const bookingsJson = await bookingsRes.json();
      const paymentsJson = await paymentsRes.json();

      if (!bookingsRes.ok || !bookingsJson.success) {
        throw new Error(bookingsJson.message || "Failed to load bookings.");
      }
      if (!paymentsRes.ok || !paymentsJson.success) {
        throw new Error(paymentsJson.message || "Failed to load payments.");
      }

      const bookingList: BookingItem[] = bookingsJson.data || [];
      setBookings(bookingList);
      setPayments(paymentsJson.data || []);

      if (bookingList.length > 0) {
        setSelectedBookingId((prev) => {
          if (initialBookingId && bookingList.some((b) => b.id === initialBookingId)) {
            return initialBookingId;
          }
          return prev && bookingList.some((b) => b.id === prev)
            ? prev
            : bookingList[0].id;
        });
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not connect to Fastify backend."
      );
    } finally {
      setLoading(false);
    }
  }, [initialBookingId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedBooking = bookings.find((b) => b.id === selectedBookingId) || null;
  const bookingAlreadyPaid = payments.some(
    (p) => p.bookingId === selectedBookingId && p.status === "PAID"
  );

  // Step 1: Initiate signed sandbox session on Fastify
  const handleInitiatePayment = async () => {
    if (!selectedBookingId) return;
    setProcessing(true);
    setErrorMsg(null);
    setStatusBanner(null);

    try {
      const res = await fetch(`${API_URL}/api/v1/payments/initiate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: selectedBookingId,
          method,
        }),
      });

      const result = await res.json();
      if (!res.ok || !result.success) {
        setErrorMsg(result.message || "Could not initiate payment.");
        return;
      }

      setActiveSession(result.data);
      await loadData();
    } catch {
      setErrorMsg("Network error while initiating payment.");
    } finally {
      setProcessing(false);
    }
  };

  // Step 2: Verify sandbox outcome with HMAC signature on Fastify
  const handleSandboxOutcome = async (
    outcome: "SUCCESS" | "FAILED" | "CANCELLED"
  ) => {
    if (!activeSession) return;
    setProcessing(true);
    setErrorMsg(null);
    setStatusBanner(null);

    try {
      const res = await fetch(`${API_URL}/api/v1/payments/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionId: activeSession.transactionId,
          outcome,
          signature: activeSession.signature,
        }),
      });

      const result = await res.json();
      if (!res.ok || !result.success) {
        setErrorMsg(result.message || "Payment verification failed.");
        return;
      }

      setActiveSession(null);
      if (result.data.status === "PAID") {
        setStatusBanner(
          `✓ Payment Verified! Ref: ${result.data.gatewayRef} (${result.data.transactionId})`
        );
      } else {
        setErrorMsg(`Payment marked as ${result.data.status}. You may retry.`);
      }
      await loadData();
    } catch {
      setErrorMsg("Network error while verifying payment.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4fbf7] text-[#11241b] pb-16">
      {/* Top Navbar matching Figma */}
      <header className="max-w-7xl mx-auto px-6 py-4">
        <div className="bg-white border border-gray-200 rounded-full px-5 py-2.5 flex items-center justify-between shadow-sm">
          <div className="flex items-center space-x-3">
            <Link
              href="/turfs"
              className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center font-black text-sm"
            >
              T
            </Link>
            <span className="text-xs font-semibold bg-gray-50 border border-gray-200 rounded-full px-3.5 py-1.5 text-gray-700">
              Sandbox Payment Gateway
            </span>
          </div>

          <nav className="hidden md:flex items-center space-x-2 text-xs font-medium">
            <Link
              href="/turfs"
              className="text-gray-600 hover:text-black px-3.5 py-1.5 rounded-full transition"
            >
              Find Turfs
            </Link>
            <Link
              href="/bookings"
              className="text-gray-600 hover:text-black px-3.5 py-1.5 rounded-full transition"
            >
              Bookings &amp; Schedule
            </Link>
            <span className="bg-black text-white px-4 py-1.5 rounded-full font-semibold">
              Payments
            </span>
          </nav>

          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center text-[11px] font-bold">
              TP
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-bold text-gray-900">Tasnim</p>
              <p className="text-[10px] text-gray-400">Player Account</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 space-y-6">
        {/* Top Banner */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
          <div>
            <div className="inline-flex items-center space-x-1.5 bg-[#e4f8ed] border border-[#a3eec5] px-2.5 py-0.5 rounded-full text-[10px] font-bold text-[#008f4c] mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00c06a]" />
              <span>HMAC-SHA256 VERIFIED SANDBOX FLOW</span>
            </div>
            <h1 className="text-xl font-extrabold text-[#11241b]">
              Booking Checkout &amp; Payment Status
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Complete payment for your turf reservation securely through Turfon Sandbox.
            </p>
          </div>

          <div className="bg-[#e8f8ef] border border-[#9ce5be] rounded-xl px-4 py-2.5">
            <p className="text-[10px] font-extrabold text-[#007a40] uppercase">
              SERVER-VERIFIED PRICING
            </p>
            <p className="text-[11px] text-[#008f4c]">
              Amounts locked from PostgreSQL Booking record
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs font-semibold flex justify-between items-center">
            <span>⚠️ {errorMsg}</span>
            <button onClick={() => setErrorMsg(null)} className="font-bold">
              ✕
            </button>
          </div>
        )}

        {statusBanner && (
          <div className="bg-[#e6f9ef] border border-[#00c06a] text-[#065f37] px-5 py-3.5 rounded-2xl text-xs font-extrabold">
            {statusBanner}
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-xs text-gray-400">
            Loading bookings and payment records...
          </div>
        ) : bookings.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center">
            <h2 className="text-base font-extrabold text-gray-900">
              No Bookings Available to Pay
            </h2>
            <p className="text-xs text-gray-500 mt-1 mb-4">
              Reserve a turf slot first, then return here to complete payment.
            </p>
            <Link
              href="/bookings"
              className="inline-block bg-[#00c06a] hover:bg-[#00ab5e] text-white text-xs font-bold px-5 py-2.5 rounded-full"
            >
              Book a Turf Slot →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT: Payment Method & Sandbox Gateway */}
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
                <div>
                  <label className="text-xs font-extrabold text-gray-800">
                    1. Select Booking to Pay
                  </label>
                  <select
                    value={selectedBookingId}
                    onChange={(e) => {
                      setActiveSession(null);
                      setSelectedBookingId(e.target.value);
                    }}
                    className="w-full mt-1.5 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold bg-gray-50 focus:outline-none focus:border-[#00c06a]"
                  >
                    {bookings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.turf?.name || "Turf"} • {b.date} ({b.startTime}-{b.endTime}) — ৳
                        {b.totalPayable.toLocaleString()} [{b.bookerName}]
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-extrabold text-gray-800">
                    2. Choose Payment Method
                  </label>
                  <div className="grid grid-cols-3 gap-3 mt-2">
                    {(
                      [
                        { id: "BKASH", label: "bKash", sub: "Mobile Wallet" },
                        { id: "NAGAD", label: "Nagad", sub: "Instant MFS" },
                        { id: "CARD", label: "Card", sub: "Visa / Mastercard" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMethod(m.id)}
                        className={`p-3 rounded-xl border text-left transition ${
                          method === m.id
                            ? "bg-[#1b362b] text-white border-[#1b362b] shadow-sm"
                            : "bg-[#f4fbf7] border-[#9be3bd] text-gray-800 hover:border-[#00c06a]"
                        }`}
                      >
                        <p className="text-xs font-extrabold">{m.label}</p>
                        <p
                          className={`text-[10px] ${
                            method === m.id ? "text-[#6ef2b4]" : "text-gray-500"
                          }`}
                        >
                          {m.sub}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {!activeSession ? (
                  <button
                    type="button"
                    disabled={processing || bookingAlreadyPaid || !selectedBooking}
                    onClick={handleInitiatePayment}
                    className="w-full bg-[#00c06a] hover:bg-[#00ab5e] disabled:bg-gray-300 text-white font-extrabold text-xs py-3.5 rounded-xl transition shadow-sm"
                  >
                    {bookingAlreadyPaid
                      ? "✓ This Booking Is Already Paid"
                      : processing
                      ? "Creating Secure Session..."
                      : `Proceed to Sandbox Checkout (৳${selectedBooking?.totalPayable.toLocaleString() || 0})`}
                  </button>
                ) : (
                  <div className="bg-[#f3fbf6] border-2 border-[#00c06a] rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#007a40]">
                        SANDBOX CHECKOUT SESSION ACTIVE
                      </span>
                      <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-[#a3eec5]">
                        {activeSession.transactionId}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600">
                      Method: <strong>{activeSession.method}</strong> • Payable:{" "}
                      <strong>৳{activeSession.amount.toLocaleString()}</strong>
                    </p>
                    <p className="text-[10px] text-gray-400 font-mono truncate">
                      HMAC Signature: {activeSession.signature}
                    </p>

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={processing}
                        onClick={() => handleSandboxOutcome("SUCCESS")}
                        className="bg-[#00c06a] hover:bg-[#00ab5e] text-white text-xs font-bold py-2.5 rounded-xl"
                      >
                        ✓ Pay Now (Success)
                      </button>
                      <button
                        type="button"
                        disabled={processing}
                        onClick={() => handleSandboxOutcome("FAILED")}
                        className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold py-2.5 rounded-xl"
                      >
                        ✕ Simulate Fail
                      </button>
                      <button
                        type="button"
                        disabled={processing}
                        onClick={() => handleSandboxOutcome("CANCELLED")}
                        className="bg-gray-700 hover:bg-gray-800 text-white text-xs font-bold py-2.5 rounded-xl"
                      >
                        Cancel Payment
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Payment History Table */}
              <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                <h2 className="text-sm font-extrabold text-gray-900 mb-3">
                  Recent Payment Transactions ({payments.length})
                </h2>

                {payments.length === 0 ? (
                  <p className="text-xs text-gray-400 py-4">
                    No payment transactions recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {payments.map((p) => (
                      <div
                        key={p.id}
                        className="border border-gray-100 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 bg-[#fafdfb]"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-gray-900">
                            {p.booking?.turf?.name || "Turf Booking"} •{" "}
                            <span className="font-mono text-[11px] text-gray-500">
                              {p.transactionId}
                            </span>
                          </p>
                          <p className="text-[11px] text-gray-500">
                            {p.method} • ৳{p.amount.toLocaleString()}
                            {p.gatewayRef ? ` • Ref: ${p.gatewayRef}` : ""}
                          </p>
                        </div>

                        <span
                          className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                            p.status === "PAID"
                              ? "bg-[#e5f8ee] text-[#008f4c]"
                              : p.status === "PENDING"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-red-50 text-red-600"
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: Booking & Receipt Summary */}
            <div className="lg:col-span-5 bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-gray-900">
                  Order Summary
                </h2>
                <span
                  className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                    bookingAlreadyPaid
                      ? "bg-[#e5f8ee] text-[#008f4c]"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {bookingAlreadyPaid ? "PAID" : "UNPAID"}
                </span>
              </div>

              {selectedBooking && (
                <div className="bg-[#f3fbf6] border border-[#b9ebd0] rounded-xl p-4 space-y-1.5 text-xs">
                  <p className="text-[9px] font-extrabold uppercase tracking-wider text-[#008f4c]">
                    BOOKING DETAILS
                  </p>
                  <p className="font-extrabold text-gray-900 text-sm">
                    {selectedBooking.turf?.name || "Turf Arena"}
                  </p>
                  <p className="text-gray-600">
                    📍 {selectedBooking.turf?.location || "Dhaka"}
                  </p>
                  <p className="text-gray-600">
                    📅 {selectedBooking.date} ({selectedBooking.startTime} -{" "}
                    {selectedBooking.endTime})
                  </p>
                  <p className="text-gray-600">
                    👤 {selectedBooking.bookerName} ({selectedBooking.contactPhone})
                  </p>
                  <p className="text-gray-600">⚽ {selectedBooking.matchType}</p>

                  <div className="pt-3 mt-2 border-t border-[#cce9d9] flex justify-between items-center">
                    <span className="font-extrabold text-gray-900">Total Payable:</span>
                    <span className="text-lg font-black text-gray-900">
                      ৳{selectedBooking.totalPayable.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}