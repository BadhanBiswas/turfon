"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface TurfDetail {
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
  hasLocker: boolean;
  hasParking: boolean;
  imageUrl: string | null;
  images?: string[];
}

export default function TurfDetailsGallery({ turfId }: { turfId: string }) {
  const [turf, setTurf] = useState<TurfDetail | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadTurf() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`${API_URL}/api/v1/turfs/${encodeURIComponent(turfId)}`);
        const result = await res.json();
        if (!res.ok || !result.success) {
          throw new Error(result.message || "Turf not found.");
        }
        setTurf(result.data);
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load turf details."
        );
      } finally {
        setLoading(false);
      }
    }
    loadTurf();
  }, [turfId]);

  const photos =
    turf?.images && turf.images.length > 0
      ? turf.images
      : turf?.imageUrl
      ? [turf.imageUrl]
      : [];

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
            <Link
              href="/turfs"
              className="text-xs font-semibold text-gray-700 hover:text-black bg-gray-50 border border-gray-200 rounded-full px-3.5 py-1.5"
            >
              ← Back to All Turfs
            </Link>
          </div>

          <nav className="hidden md:flex items-center space-x-2 text-xs font-medium">
            <Link
              href="/turfs"
              className="bg-black text-white px-4 py-1.5 rounded-full font-semibold"
            >
              Find Turfs
            </Link>
            <Link
              href="/bookings"
              className="text-gray-600 hover:text-black px-3.5 py-1.5 rounded-full"
            >
              Bookings &amp; Schedule
            </Link>
            <Link
              href="/maps"
              className="text-gray-600 hover:text-black px-3.5 py-1.5 rounded-full"
            >
              Maps &amp; Directions
            </Link>
          </nav>

          <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center text-[11px] font-bold">
            TP
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-4 space-y-6">
        {loading ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-xs text-gray-400">
            Loading turf gallery...
          </div>
        ) : errorMsg || !turf ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center space-y-3">
            <p className="text-sm font-bold text-red-600">
              {errorMsg || "Turf not found."}
            </p>
            <Link
              href="/turfs"
              className="inline-block bg-black text-white text-xs font-bold px-5 py-2.5 rounded-full"
            >
              Back to Turfs
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT: Multi-Image Gallery */}
            <div className="lg:col-span-7 bg-white border border-gray-200 rounded-3xl p-4 shadow-sm space-y-3">
              <div className="relative h-72 sm:h-96 rounded-2xl overflow-hidden bg-[#1b6b3e] flex items-center justify-center">
                {photos.length > 0 ? (
                  <>
                    <img
                      src={photos[activeIndex]}
                      alt={`${turf.name} photo ${activeIndex + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {photos.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveIndex((prev) =>
                              prev === 0 ? photos.length - 1 : prev - 1
                            )
                          }
                          className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/65 hover:bg-black text-white w-9 h-9 rounded-full font-bold text-sm"
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveIndex((prev) =>
                              prev === photos.length - 1 ? 0 : prev + 1
                            )
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/65 hover:bg-black text-white w-9 h-9 rounded-full font-bold text-sm"
                        >
                          ›
                        </button>
                      </>
                    )}
                    <span className="absolute bottom-3 right-3 bg-black/75 text-white text-[11px] font-bold px-3 py-1 rounded-full">
                      {activeIndex + 1} / {photos.length}
                    </span>
                  </>
                ) : (
                  <p className="text-white/80 text-xs font-semibold">
                    No photos uploaded for this turf yet.
                  </p>
                )}
              </div>

              {/* Thumbnail Strip of All Uploaded Images */}
              {photos.length > 0 && (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                  {photos.map((src, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`h-16 rounded-xl overflow-hidden border-2 transition ${
                        idx === activeIndex
                          ? "border-[#00c06a] scale-[1.02]"
                          : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={src}
                        alt={`Thumbnail ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT: Venue Info & Quick Actions */}
            <div className="lg:col-span-5 bg-white border border-gray-200 rounded-3xl p-6 shadow-sm space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold bg-[#eaf8f0] text-[#008f4c] px-2.5 py-1 rounded-full">
                    {turf.sport}
                  </span>
                  <span className="bg-[#fef6dc] text-[#9b6b00] text-xs font-bold px-2.5 py-0.5 rounded-full border border-[#f5e19c]">
                    ★ {turf.rating} ({turf.reviewCount})
                  </span>
                </div>
                <h1 className="text-2xl font-extrabold text-[#11241b] mt-3">
                  {turf.name}
                </h1>
                <p className="text-xs text-gray-500 mt-1">📍 {turf.location}</p>
              </div>

              <div className="bg-[#f4fbf7] border border-[#cdeedd] rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Surface Type:</span>
                  <span className="font-bold">{turf.surface || "Synthetic Turf"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Field Size:</span>
                  <span className="font-bold">{turf.fieldSize || "7-a-side"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Floodlights:</span>
                  <span className="font-bold">
                    {turf.hasFloodlights ? "✓ Available" : "No"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Shower / Locker:</span>
                  <span className="font-bold">
                    {turf.hasLocker ? "✓ Available" : "No"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Free Parking:</span>
                  <span className="font-bold">
                    {turf.hasParking ? "✓ Available" : "No"}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                <div>
                  <span className="text-2xl font-black text-gray-900">
                    ৳{turf.pricePerHour.toLocaleString()}
                  </span>
                  <span className="text-xs text-gray-400"> / hour</span>
                </div>
                <span className="text-[11px] font-bold text-[#008f4c]">
                  {photos.length} Field Photo{photos.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="space-y-2.5">
                <Link
                  href={`/bookings?turfId=${turf.id}`}
                  className="block w-full text-center bg-[#00c06a] hover:bg-[#00ab5e] text-white font-extrabold text-xs py-3.5 rounded-xl transition shadow-sm"
                >
                  Check Availability &amp; Book Slot →
                </Link>
                <Link
                  href={`/maps?turfId=${turf.id}`}
                  className="block w-full text-center bg-black hover:bg-gray-800 text-white font-bold text-xs py-3 rounded-xl transition"
                >
                  📍 View Location &amp; Directions
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}