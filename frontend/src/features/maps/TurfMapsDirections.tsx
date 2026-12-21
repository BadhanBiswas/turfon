"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface TurfLocation {
  id: string;
  name: string;
  location: string;
  sport: string;
  pricePerHour: number;
  rating: number;
  latitude: number | null;
  longitude: number | null;
  googleMapsUrl: string;
}

interface DirectionStep {
  stepNumber: number;
  instruction: string;
  distanceText: string;
  durationText: string;
}

interface DirectionsResult {
  provider: "OSRM_FREE_ROUTING" | "GOOGLE_MAPS_LINK_FALLBACK";
  apiNotice: string | null;
  origin: string;
  destination: string;
  mode: "driving" | "walking" | "transit";
  googleMapsDirectionsUrl: string;
  route: {
    summary: string;
    distanceText: string;
    durationText: string;
    startAddress: string;
    endAddress: string;
    steps: DirectionStep[];
  } | null;
}

export default function TurfMapsDirections() {
  const searchParams = useSearchParams();
  const initialTurfId = searchParams.get("turfId");

  const [turfs, setTurfs] = useState<TurfLocation[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTurfId, setSelectedTurfId] = useState("");

  const [origin, setOrigin] = useState("BRAC University, Merul Badda, Dhaka");
  const [mode, setMode] = useState<"driving" | "walking" | "transit">("driving");
  const [directions, setDirections] = useState<DirectionsResult | null>(null);

  const [loadingTurfs, setLoadingTurfs] = useState(true);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchTurfs = useCallback(async () => {
    setLoadingTurfs(true);
    setErrorMsg(null);
    try {
      const q = searchTerm.trim()
        ? `?search=${encodeURIComponent(searchTerm.trim())}`
        : "";
      const res = await fetch(`${API_URL}/api/v1/maps/turfs${q}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load turf locations.");
      }

      const list: TurfLocation[] = json.data || [];
      setTurfs(list);
      if (list.length > 0) {
        setSelectedTurfId((prev) => {
          if (initialTurfId && list.some((t) => t.id === initialTurfId)) {
            return initialTurfId;
          }
          return prev && list.some((t) => t.id === prev) ? prev : list[0].id;
        });
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not load turf locations."
      );
    } finally {
      setLoadingTurfs(false);
    }
  }, [searchTerm, initialTurfId]);

  useEffect(() => {
    fetchTurfs();
  }, [fetchTurfs]);

  const selectedTurf = turfs.find((t) => t.id === selectedTurfId) || null;

  const handleGetDirections = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedTurfId || !origin.trim()) return;

    setLoadingRoute(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({
        turfId: selectedTurfId,
        origin: origin.trim(),
        mode,
      });
      const res = await fetch(
        `${API_URL}/api/v1/maps/directions?${params.toString()}`
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to get directions.");
      }
      setDirections(json.data);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not calculate directions."
      );
    } finally {
      setLoadingRoute(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg("Browser geolocation is not supported.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOrigin(
          `${pos.coords.latitude.toFixed(6)},${pos.coords.longitude.toFixed(6)}`
        );
      },
      () => {
        setErrorMsg("Location access denied. Type your starting address manually.");
      }
    );
  };

  const mapQuery = selectedTurf
    ? selectedTurf.latitude !== null && selectedTurf.longitude !== null
      ? `${selectedTurf.latitude},${selectedTurf.longitude}`
      : `${selectedTurf.name}, ${selectedTurf.location}, Dhaka`
    : "Dhaka, Bangladesh";

  const embedMapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(
    mapQuery
  )}&z=15&output=embed`;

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
              Google Maps &amp; Directions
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
            <Link
              href="/payments"
              className="text-gray-600 hover:text-black px-3.5 py-1.5 rounded-full transition"
            >
              Payments
            </Link>
            <span className="bg-black text-white px-4 py-1.5 rounded-full font-semibold">
              Maps &amp; Directions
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

      <main className="max-w-7xl mx-auto px-6 space-y-5">
        {/* Header Banner */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
          <div>
            <div className="inline-flex items-center space-x-1.5 bg-[#e4f8ed] border border-[#a3eec5] px-2.5 py-0.5 rounded-full text-[10px] font-bold text-[#008f4c] mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00c06a]" />
              <span>GOOGLE MAPS PLATFORM • LIVE ROUTE FINDER</span>
            </div>
            <h1 className="text-xl font-extrabold text-[#11241b]">
              Turf Locations &amp; Turn-by-Turn Directions
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Select any registered turf to view its map pin and calculate travel directions.
            </p>
          </div>

          {selectedTurf && (
            <div className="flex items-center space-x-2">
              <a
                href={
                  directions?.googleMapsDirectionsUrl || selectedTurf.googleMapsUrl
                }
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#00c06a] hover:bg-[#00ab5e] text-white text-xs font-bold px-4 py-2.5 rounded-full transition shadow-sm"
              >
                Open in Google Maps ↗
              </a>
              <Link
                href={`/bookings?turfId=${selectedTurf.id}`}
                className="bg-black hover:bg-gray-800 text-white text-xs font-bold px-4 py-2.5 rounded-full transition"
              >
                Book Slot
              </Link>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs font-semibold">
            ⚠️ {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Turf Location List */}
          <div className="lg:col-span-4 bg-white border border-gray-200 rounded-2xl p-4 shadow-sm space-y-3">
            <h2 className="text-sm font-extrabold text-gray-900">
              Turf Locations ({turfs.length})
            </h2>
            <input
              type="text"
              placeholder="Filter turf by name or area..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#00c06a]"
            />

            {loadingTurfs ? (
              <p className="text-xs text-gray-400 py-8 text-center">
                Loading turf locations...
              </p>
            ) : turfs.length === 0 ? (
              <p className="text-xs text-gray-400 py-8 text-center">
                No turfs found in PostgreSQL.
              </p>
            ) : (
              <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                {turfs.map((t) => {
                  const active = t.id === selectedTurfId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSelectedTurfId(t.id);
                        setDirections(null);
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition ${
                        active
                          ? "bg-[#1b362b] border-[#1b362b] text-white"
                          : "bg-[#f8fcfa] border-gray-200 hover:border-[#00c06a]"
                      }`}
                    >
                      <p className="text-xs font-extrabold">{t.name}</p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          active ? "text-gray-300" : "text-gray-500"
                        }`}
                      >
                        📍 {t.location}
                      </p>
                      <div className="flex items-center justify-between mt-1.5 text-[10px]">
                        <span
                          className={
                            active ? "text-[#6ef2b4] font-bold" : "text-[#008f4c] font-bold"
                          }
                        >
                          {t.sport}
                        </span>
                        <span className={active ? "text-gray-300" : "text-gray-400"}>
                          ৳{t.pricePerHour}/hr
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT: Map Embed + Directions Finder */}
          <div className="lg:col-span-8 space-y-5">
            {/* Embedded Map */}
            <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="h-72 md:h-80 w-full bg-gray-100">
                <iframe
                  title="Turf Location Map"
                  src={embedMapSrc}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-100 flex flex-wrap justify-between items-center text-[11px] text-gray-500">
                <span>
                  Selected Pin: <strong>{selectedTurf?.name || "Dhaka"}</strong> (
                  {selectedTurf?.location || "Select a turf"})
                </span>
                <span>Map data © Google</span>
              </div>
            </div>

            {/* Directions Request Card */}
            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-extrabold text-gray-900">
                Get Directions to {selectedTurf?.name || "Turf"}
              </h2>

              <form
                onSubmit={handleGetDirections}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
              >
                <div className="md:col-span-6">
                  <label className="text-[11px] font-bold text-gray-700">
                    Your Starting Location
                  </label>
                  <div className="flex mt-1 gap-1.5">
                    <input
                      type="text"
                      required
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                      placeholder="e.g. BRAC University, Dhaka"
                      className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#00c06a]"
                    />
                    <button
                      type="button"
                      onClick={handleUseCurrentLocation}
                      className="bg-[#e8f8ef] hover:bg-[#d3f2e1] text-[#007a40] text-[11px] font-bold px-3 rounded-xl border border-[#9ce5be]"
                    >
                      📍 GPS
                    </button>
                  </div>
                </div>

                <div className="md:col-span-3">
                  <label className="text-[11px] font-bold text-gray-700">
                    Travel Mode
                  </label>
                  <select
                    value={mode}
                    onChange={(e) =>
                      setMode(e.target.value as "driving" | "walking" | "transit")
                    }
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-xs bg-white focus:outline-none"
                  >
                    <option value="driving">🚗 Driving</option>
                    <option value="walking">🚶 Walking</option>
                    <option value="transit">🚌 Transit</option>
                  </select>
                </div>

                <div className="md:col-span-3">
                  <button
                    type="submit"
                    disabled={loadingRoute || !selectedTurfId}
                    className="w-full bg-black hover:bg-gray-800 disabled:bg-gray-300 text-white text-xs font-bold py-2.5 rounded-xl transition"
                  >
                    {loadingRoute ? "Finding Route..." : "Get Directions"}
                  </button>
                </div>
              </form>

              {/* Directions Output */}
              {directions && (
                <div className="pt-3 border-t border-gray-100 space-y-3">
                  {directions.apiNotice && (
                    <div className="bg-amber-50 border border-amber-200 text-amber-800 px-3.5 py-2.5 rounded-xl text-xs">
                      ℹ️ {directions.apiNotice}{" "}
                      <a
                        href={directions.googleMapsDirectionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline font-bold ml-1"
                      >
                        Launch Turn-by-Turn in Google Maps ↗
                      </a>
                    </div>
                  )}

                  {directions.route && (
                    <div className="space-y-3">
                      <div className="bg-[#f3fbf6] border border-[#b9ebd0] rounded-xl p-3.5 flex flex-wrap justify-between items-center gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-[#007a40]">
                            Via {directions.route.summary}
                          </p>
                          <p className="text-[11px] text-gray-600">
                            {directions.route.startAddress} →{" "}
                            {directions.route.endAddress}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-black text-gray-900">
                            {directions.route.distanceText} •{" "}
                            {directions.route.durationText}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                        {directions.route.steps.map((s) => (
                          <div
                            key={s.stepNumber}
                            className="border border-gray-100 rounded-xl px-3 py-2 flex justify-between items-center text-xs bg-[#fafdfb]"
                          >
                            <span>
                              <strong className="text-[#008f4c] mr-1.5">
                                {s.stepNumber}.
                              </strong>
                              {s.instruction}
                            </span>
                            <span className="text-[10px] text-gray-400 whitespace-nowrap ml-3">
                              {s.distanceText} ({s.durationText})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}