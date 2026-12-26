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
  paidAt: string | null;
  createdAt: string;
  booking?: BookingItem;
}

export default function PaymentCheckout() {
  const searchParams = useSearchParams();
  const initialBookingId = searchParams.get("bookingId");
  const callbackStatus = searchParams.get("status");
  const callbackTranId = searchParams.get("tranId");

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [selectedBookingId, setSelectedBookingId] = useState<string>("");
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [method, setMethod] = useState<"BKASH" | "NAGAD" | "CARD">("BKASH");

  const [loading, setLoading] = useState(true);
  const [redirecting, setRedirecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  // Redirect to real SSLCommerz Sandbox GatewayPageURL
  const handlePayWithSslCommerz = async () => {
    if (!selectedBookingId) return;
    setRedirecting(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`${API_URL}/api/v1/payments/sslcommerz/init`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: selectedBookingId,
          method,
        }),
      });

      const result = await res.json();
      if (!res.ok || !result.success || !result.data?.gatewayUrl) {
        setErrorMsg(result.message || "Could not start SSLCommerz checkout.");
        setRedirecting(false);
        return;
      }

      window.location.href = result.data.gatewayUrl;
    } catch {
      setErrorMsg("Network error while connecting to SSLCommerz.");
      setRedirecting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4fbf7] text-[#11241b] pb-16">
      {/* Top Navbar */}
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
              SSLCommerz Payment Gateway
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
        <div className="bg-white border border-gray-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
          <div>
            <div className="inline-flex items-center space-x-1.5 bg-[#e4f8ed] border border-[#a3eec5] px-2.5 py-0.5 rounded-full text-[10px] font-bold text-[#008f4c] mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00c06a]" />
              <span>SSLCOMMERZ SANDBOX • ORDER VALIDATED</span>
            </div>
            <h1 className="text-xl font-extrabold text-[#11241b]">
              Booking Checkout via SSLCommerz
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Pay securely using bKash, Nagad, Rocket, or Visa/Mastercard on SSLCommerz.
            </p>
          </div>

          <div className="bg-[#e8f8ef] border border-[#9ce5be] rounded-xl px-4 py-2.5">
            <p className="text-[10px] font-extrabold text-[#007a40] uppercase">
              SERVER-VERIFIED GATEWAY
            </p>
            <p className="text-[11px] text-[#008f4c]">
              Validated via SSLCommerz val_id API
            </p>
          </div>
        </div>

        {/* Callback Result Banners */}
        {callbackStatus === "success" && (
          <div className="bg-[#e6f9ef] border border-[#00c06a] text-[#065f37] px-5 py-3.5 rounded-2xl text-xs font-extrabold">
            ✓ Payment Verified with SSLCommerz! Transaction ID: {callbackTranId}
          </div>
        )}
        {(callbackStatus === "failed" || callbackStatus === "cancelled") && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 px-5 py-3.5 rounded-2xl text-xs font-bold">
            ⚠️ Payment was {callbackStatus} on SSLCommerz
            {callbackTranId ? ` (${callbackTranId})` : ""}. You can try again below.
          </div>
        )}

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs font-semibold flex justify-between items-center">
            <span>⚠️ {errorMsg}</span>
            <button onClick={() => setErrorMsg(null)} className="font-bold">
              ✕
            </button>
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
              Reserve a turf slot first, then return here to pay via SSLCommerz.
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
            {/* LEFT: Checkout + History */}
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
                <div>
                  <label className="text-xs font-extrabold text-gray-800">
                    1. Select Booking to Pay
                  </label>
                  <select
                    value={selectedBookingId}
                    onChange={(e) => setSelectedBookingId(e.target.value)}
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
                    2. Preferred Payment Option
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

                <button
                  type="button"
                  disabled={redirecting || bookingAlreadyPaid || !selectedBooking}
                  onClick={handlePayWithSslCommerz}
                  className="w-full bg-[#00c06a] hover:bg-[#00ab5e] disabled:bg-gray-300 text-white font-extrabold text-xs py-3.5 rounded-xl transition shadow-sm"
                >
                  {bookingAlreadyPaid
                    ? "✓ This Booking Is Already Paid"
                    : redirecting
                    ? "Redirecting to SSLCommerz..."
                    : `Pay ৳${selectedBooking?.totalPayable.toLocaleString() || 0} with SSLCommerz →`}
                </button>
              </div>

              {/* Payment History */}
              <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                <h2 className="text-sm font-extrabold text-gray-900 mb-3">
                  SSLCommerz Payment Transactions ({payments.length})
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
                            {p.provider} ({p.method}) • ৳{p.amount.toLocaleString()}
                            {p.gatewayRef ? ` • Bank Ref: ${p.gatewayRef}` : ""}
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

            {/* RIGHT: Order Summary */}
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