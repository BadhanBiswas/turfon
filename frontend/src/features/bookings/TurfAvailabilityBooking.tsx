"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface Turf {
  id: string;
  name: string;
  location: string;
  sport: string;
  surface: string | null;
  pricePerHour: number;
  fieldSize: string | null;
  rating: number;
  reviewCount: number;
  hasFloodlights: boolean;
}

interface TimeSlot {
  startTime: string;
  endTime: string;
  period: "morning" | "afternoon" | "evening";
  price: number;
  isBooked: boolean;
  bookedBy: string | null;
  bookingCode: string | null;
}

interface BookingResponse {
  id: string;
  bookingCode: string;
  date: string;
  startTime: string;
  endTime: string;
  bookerName: string;
  totalPayable: number;
}

function getNext7Days() {
  const days = [];
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const iso = d.toISOString().split("T")[0];
    const weekday = d.toLocaleDateString("en-US", { weekday: "short" });
    const dayMonth = d.toLocaleDateString("en-US", {
      day: "2-digit",
      month: "short",
    });
    const fullLabel = d.toLocaleDateString("en-US", {
      weekday: "long",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    days.push({ iso, weekday, dayMonth, fullLabel });
  }
  return days;
}

export default function TurfAvailabilityBooking() {
  const searchParams = useSearchParams();
  const initialTurfId = searchParams.get("turfId");

  const dates = getNext7Days();

  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [selectedTurfId, setSelectedTurfId] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>(dates[0].iso);

  const [activeTurf, setActiveTurf] = useState<Turf | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);

  const [loadingTurfs, setLoadingTurfs] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successBooking, setSuccessBooking] = useState<BookingResponse | null>(null);

  const [bookerName, setBookerName] = useState("Tasnim");
  const [contactPhone, setContactPhone] = useState("+880 1712-345678");
  const [matchType, setMatchType] = useState("7v7 Friendly Scrimmage");

  // 1. Fetch real turfs from Fastify (/api/v1/turfs)
  useEffect(() => {
    async function loadTurfs() {
      setLoadingTurfs(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`${API_URL}/api/v1/turfs`);
        const result = await res.json();
        if (!res.ok || !result.success) {
          throw new Error(result.message || "Failed to load turfs from backend.");
        }

        const list: Turf[] = result.data || [];
        setTurfs(list);
        if (list.length > 0) {
          const matched = list.find((t) => t.id === initialTurfId);
          setSelectedTurfId(matched ? matched.id : list[0].id);
        }
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error ? err.message : "Could not connect to Fastify backend."
        );
      } finally {
        setLoadingTurfs(false);
      }
    }
    loadTurfs();
  }, [initialTurfId]);

  // 2. Fetch live slot availability from Fastify (/api/v1/bookings/availability)
  const fetchAvailability = useCallback(async () => {
    if (!selectedTurfId || !selectedDate) return;
    setLoadingSlots(true);
    setErrorMsg(null);
    setSelectedSlot(null);

    try {
      const res = await fetch(
        `${API_URL}/api/v1/bookings/availability?turfId=${encodeURIComponent(
          selectedTurfId
        )}&date=${encodeURIComponent(selectedDate)}`
      );
      const result = await res.json();
      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to load slot availability.");
      }

      setActiveTurf(result.data.turf);
      setSlots(result.data.slots);

      const firstOpen = result.data.slots.find((s: TimeSlot) => !s.isBooked);
      if (firstOpen) setSelectedSlot(firstOpen);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load slot schedule."
      );
    } finally {
      setLoadingSlots(false);
    }
  }, [selectedTurfId, selectedDate]);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  // 3. Create booking record via Fastify (POST /api/v1/bookings)
  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTurfId || !selectedSlot) {
      setErrorMsg("Please select an available time slot first.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessBooking(null);

    try {
      const res = await fetch(`${API_URL}/api/v1/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          turfId: selectedTurfId,
          bookerName,
          contactPhone,
          date: selectedDate,
          startTime: selectedSlot.startTime,
          endTime: selectedSlot.endTime,
          matchType,
        }),
      });

      const result = await res.json();
      if (!res.ok || !result.success) {
        setErrorMsg(result.message || "Booking failed.");
        await fetchAvailability();
        return;
      }

      setSuccessBooking(result.data);
      await fetchAvailability();
    } catch {
      setErrorMsg("Network error while creating booking.");
    } finally {
      setSubmitting(false);
    }
  };

  const activeDateObj = dates.find((d) => d.iso === selectedDate) || dates[0];
  const morningSlots = slots.filter((s) => s.period === "morning");
  const afternoonSlots = slots.filter((s) => s.period === "afternoon");
  const eveningSlots = slots.filter((s) => s.period === "evening");

  const platformFee = 50;
  const baseFee = selectedSlot ? selectedSlot.price : activeTurf?.pricePerHour || 0;
  const totalPayable = baseFee + platformFee;

  return (
    <div className="min-h-screen bg-[#f3faf6] text-[#11241b] pb-16">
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

            {turfs.length > 0 && (
              <select
                value={selectedTurfId}
                onChange={(e) => {
                  setSuccessBooking(null);
                  setSelectedTurfId(e.target.value);
                }}
                className="text-xs font-semibold bg-gray-50 border border-gray-200 rounded-full px-3.5 py-1.5 text-gray-800 focus:outline-none"
              >
                {turfs.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} — {t.location}
                  </option>
                ))}
              </select>
            )}
          </div>

          <nav className="hidden md:flex items-center space-x-2 text-xs font-medium">
            <Link
              href="/turfs"
              className="text-gray-600 hover:text-black px-3.5 py-1.5 rounded-full transition"
            >
              Find Turfs
            </Link>
            <span className="bg-black text-white px-4 py-1.5 rounded-full font-semibold">
              Bookings &amp; Schedule
            </span>
            <Link
              href="/turfs"
              className="text-gray-600 hover:text-black px-3.5 py-1.5 rounded-full transition"
            >
              Tournaments
            </Link>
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

      <main className="max-w-7xl mx-auto px-6 space-y-5">
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs font-semibold flex items-center justify-between">
            <span>⚠️ {errorMsg}</span>
            <button
              onClick={() => setErrorMsg(null)}
              className="text-red-500 hover:text-red-800 font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {successBooking && (
          <div className="bg-[#e6f9ef] border border-[#00c06a] text-[#065f37] px-5 py-3.5 rounded-2xl text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-extrabold text-sm">
                ✓ Booking Confirmed ({successBooking.bookingCode})
              </p>
              <p className="mt-0.5">
                Reserved {successBooking.startTime} - {successBooking.endTime} on{" "}
                {successBooking.date} for {successBooking.bookerName}. Total: ৳
                {successBooking.totalPayable}
              </p>
            </div>
            <span className="bg-[#00c06a] text-white font-bold px-3 py-1 rounded-full">
              SAVED TO POSTGRESQL
            </span>
            <Link
              href={`/payments?bookingId=${successBooking.id}`}
              className="bg-black hover:bg-gray-800 text-white font-bold px-3.5 py-1.5 rounded-full"
            >
              Proceed to Payment →
            </Link>
          </div>
        )}

        {!loadingTurfs && turfs.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center">
            <h2 className="text-lg font-extrabold text-gray-900">
              No Turfs Found in Database
            </h2>
            <p className="text-xs text-gray-500 mt-1 mb-4">
              Create at least one turf record first so you can view its schedule and create bookings.
            </p>
            <Link
              href="/turfs"
              className="inline-block bg-[#00c06a] hover:bg-[#00ab5e] text-white text-xs font-bold px-5 py-2.5 rounded-full"
            >
              Go to Turf Search &amp; Add a Turf
            </Link>
          </div>
        ) : (
          <>
            {activeTurf && (
              <div className="bg-white border border-gray-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
                <div>
                  <div className="flex items-center space-x-2.5">
                    <h1 className="text-xl font-extrabold text-[#11241b]">
                      {activeTurf.name} — Pitch 1
                    </h1>
                    <span className="bg-[#fef6dc] text-[#9b6b00] text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-[#f5e19c]">
                      ★ {activeTurf.rating} ({activeTurf.reviewCount})
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {activeTurf.surface || "FIFA Pro Synthetic"} •{" "}
                    {activeTurf.fieldSize || "7-a-side"} • {activeTurf.location}
                  </p>
                </div>

                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <p className="text-lg font-black text-gray-900">
                      ৳{activeTurf.pricePerHour.toLocaleString()}{" "}
                      <span className="text-xs font-normal text-gray-400">
                        / hr
                      </span>
                    </p>
                    <p className="text-[11px] font-semibold text-[#008f4c]">
                      {activeTurf.hasFloodlights
                        ? "Night Floodlights Included"
                        : "Daylight Facility"}
                    </p>
                  </div>

                  <div className="bg-[#e8f8ef] border border-[#9ce5be] rounded-xl px-3.5 py-2 text-left">
                    <p className="text-[10px] font-extrabold text-[#007a40] uppercase tracking-wide">
                      ANTI-OVERLAP PROTECTION
                    </p>
                    <p className="text-[10px] text-[#008f4c]">
                      Double-booking prevention active
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT: Date & Hourly Schedule */}
              <div className="lg:col-span-8 space-y-5">
                <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-extrabold text-gray-700 mr-2">
                      Select Date:
                    </span>
                    {dates.map((d) => {
                      const active = d.iso === selectedDate;
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          onClick={() => {
                            setSuccessBooking(null);
                            setSelectedDate(d.iso);
                          }}
                          className={`px-3.5 py-2 rounded-xl text-center transition border ${
                            active
                              ? "bg-black text-white border-black shadow-sm"
                              : "bg-white text-gray-700 border-gray-200 hover:border-gray-400"
                          }`}
                        >
                          <p
                            className={`text-[10px] ${
                              active ? "text-gray-300" : "text-gray-400"
                            }`}
                          >
                            {d.weekday}
                          </p>
                          <p className="text-xs font-bold">{d.dayMonth}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-gray-100">
                    <h2 className="text-sm font-extrabold text-gray-900">
                      Hourly Slot Schedule &amp; Live Availability
                    </h2>
                    <div className="flex items-center space-x-3 text-[11px] font-semibold">
                      <span className="flex items-center space-x-1 bg-[#e8f8ef] text-[#008f4c] px-2.5 py-0.5 rounded-full">
                        <span className="w-2 h-2 rounded-full bg-[#00c06a]" />
                        <span>Available</span>
                      </span>
                      <span className="flex items-center space-x-1 bg-[#1e3a2f] text-white px-2.5 py-0.5 rounded-full">
                        <span className="w-2 h-2 rounded-full bg-[#00c06a]" />
                        <span>Selected</span>
                      </span>
                      <span className="flex items-center space-x-1 bg-gray-100 text-gray-500 px-2.5 py-0.5 rounded-full">
                        <span>🔒 Booked (Locked)</span>
                      </span>
                    </div>
                  </div>

                  {loadingSlots ? (
                    <div className="py-12 text-center text-xs text-gray-400">
                      Checking live database availability...
                    </div>
                  ) : (
                    <div className="space-y-6 pt-4">
                      <SlotSection
                        title="Morning Slots (06:00 – 12:00)"
                        slots={morningSlots}
                        selectedSlot={selectedSlot}
                        onSelect={setSelectedSlot}
                      />
                      <SlotSection
                        title="Afternoon Slots (12:00 – 17:00)"
                        slots={afternoonSlots}
                        selectedSlot={selectedSlot}
                        onSelect={setSelectedSlot}
                      />
                      <SlotSection
                        title="Evening Peak & Night Floodlights (17:00 – 00:00) — High Demand"
                        slots={eveningSlots}
                        selectedSlot={selectedSlot}
                        onSelect={setSelectedSlot}
                      />
                    </div>
                  )}
                </div>

                <div className="bg-[#f7fbf9] border border-[#cce9d9] rounded-2xl p-4">
                  <p className="text-xs font-extrabold text-gray-800">
                    Overlap Prevention &amp; Concurrency Lock System
                  </p>
                  <p className="text-[11px] text-gray-500 mt-1">
                    All bookings are validated atomically inside a Serializable PostgreSQL
                    transaction to guarantee zero double-bookings.
                  </p>
                </div>
              </div>

              {/* RIGHT: Create Booking Form */}
              <div className="lg:col-span-4 bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-gray-900">
                    Create Booking Record
                  </h2>
                  <span className="text-[10px] font-bold bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">
                    {successBooking ? successBooking.bookingCode : "NEW SLOT"}
                  </span>
                </div>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Fill player details and confirm your reserved slot.
                </p>

                <div className="mt-4 bg-[#f3fbf6] border border-[#b9ebd0] rounded-xl p-3.5 space-y-1">
                  <p className="text-[9px] font-extrabold uppercase tracking-wider text-[#008f4c]">
                    RESERVED SLOT DETAILS
                  </p>
                  <p className="text-xs font-extrabold text-gray-900">
                    {activeTurf ? `${activeTurf.name} (Pitch 1)` : "Select a Turf"}
                  </p>
                  <p className="text-[11px] text-gray-600">
                    📅 {activeDateObj.fullLabel}
                  </p>
                  <p className="text-[11px] font-bold text-[#007a40]">
                    ⏰{" "}
                    {selectedSlot
                      ? `${selectedSlot.startTime} - ${selectedSlot.endTime} (1 Hour Slot)`
                      : "No open slot selected"}
                  </p>
                </div>

                <form onSubmit={handleCreateBooking} className="mt-4 space-y-3.5">
                  <div>
                    <label className="text-[11px] font-bold text-gray-700">
                      Player / Booker Name
                    </label>
                    <input
                      type="text"
                      required
                      value={bookerName}
                      onChange={(e) => setBookerName(e.target.value)}
                      placeholder="Tasnim"
                      className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#00c06a]"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-gray-700">
                      Contact Phone Number
                    </label>
                    <input
                      type="text"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+880 1712-345678"
                      className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#00c06a]"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-gray-700">
                      Match Type / Squad
                    </label>
                    <input
                      type="text"
                      required
                      value={matchType}
                      onChange={(e) => setMatchType(e.target.value)}
                      placeholder="7v7 Friendly Scrimmage"
                      className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#00c06a]"
                    />
                  </div>

                  <div className="pt-3 border-t border-gray-100 space-y-1.5 text-xs">
                    <div className="flex justify-between text-gray-500">
                      <span>Base Ground Fee (1 Hour):</span>
                      <span className="font-semibold text-gray-800">
                        ৳{baseFee.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-gray-500">
                      <span>Night Floodlights &amp; Amenities:</span>
                      <span className="font-bold text-[#008f4c]">FREE</span>
                    </div>
                    <div className="flex justify-between text-gray-500">
                      <span>Platform Booking Fee:</span>
                      <span className="font-semibold text-gray-800">
                        ৳{platformFee}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                      <span className="font-extrabold text-gray-900">
                        Total Payable:
                      </span>
                      <span className="text-lg font-black text-gray-900">
                        ৳{totalPayable.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !selectedSlot}
                    className="w-full bg-[#00c06a] hover:bg-[#00ab5e] disabled:bg-gray-300 text-white font-extrabold text-xs py-3 rounded-xl transition shadow-sm"
                  >
                    {submitting
                      ? "Validating & Saving..."
                      : "Confirm & Create Booking Record"}
                  </button>

                  <p className="text-[10px] text-center text-gray-400">
                    ✓ Instant Confirmation • Zero Double Booking
                  </p>
                </form>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function SlotSection({
  title,
  slots,
  selectedSlot,
  onSelect,
}: {
  title: string;
  slots: TimeSlot[];
  selectedSlot: TimeSlot | null;
  onSelect: (slot: TimeSlot) => void;
}) {
  return (
    <div>
      <p className="text-xs font-bold text-gray-500 mb-2.5">{title}</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
        {slots.map((slot) => {
          const isSelected =
            selectedSlot?.startTime === slot.startTime && !slot.isBooked;

          if (slot.isBooked) {
            return (
              <div
                key={slot.startTime}
                className="bg-gray-100 border border-gray-200 rounded-xl px-3 py-2.5 text-left opacity-75 cursor-not-allowed"
              >
                <p className="text-xs font-bold text-gray-400 line-through">
                  {slot.startTime} - {slot.endTime}
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5 truncate">
                  Booked ({slot.bookedBy})
                </p>
              </div>
            );
          }

          return (
            <button
              key={slot.startTime}
              type="button"
              onClick={() => onSelect(slot)}
              className={`rounded-xl px-3 py-2.5 text-left border transition ${
                isSelected
                  ? "bg-[#1b362b] border-[#1b362b] text-white shadow-sm"
                  : "bg-[#f4fbf7] border-[#9be3bd] text-gray-800 hover:border-[#00c06a]"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold">
                  {slot.startTime} - {slot.endTime}
                </p>
                {isSelected && <span className="text-[10px]">✓</span>}
              </div>
              <p
                className={`text-[10px] mt-0.5 font-semibold ${
                  isSelected ? "text-[#6ef2b4]" : "text-[#008f4c]"
                }`}
              >
                ৳{slot.price.toLocaleString()} {isSelected ? "• Selected" : ""}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}