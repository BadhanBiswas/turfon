"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";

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
  hasLocker: boolean;
  hasParking: boolean;
  imageUrl: string | null;
  images?: string[];
}

function getPitchType(sport: string): "football" | "cricket" | "court" {
  const s = sport.toLowerCase();
  if (s.includes("cricket")) return "cricket";
  if (s.includes("badminton") || s.includes("tennis")) return "court";
  return "football";
}

// Compress selected image file in browser so uploads are fast and reliable
function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const maxWidth = 1200;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function TurfSearchListing() {
  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Search & Filter states
  const [searchLocation, setSearchLocation] = useState("");
  const [activeSportTab, setActiveSportTab] = useState("All Turfs");
  const [selectedSurface, setSelectedSurface] = useState("All Surfaces");
  const [selectedMaxPrice, setSelectedMaxPrice] = useState("");
  const [selectedFieldSize, setSelectedFieldSize] = useState("All Sizes");
  const [sortBy, setSortBy] = useState("newest");
  const [floodlights, setFloodlights] = useState(false);
  const [locker, setLocker] = useState(false);
  const [parking, setParking] = useState(false);

  // Add Turf Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [compressingImages, setCompressingImages] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [newTurf, setNewTurf] = useState({
    name: "",
    location: "",
    sport: "Football (7-a-side)",
    surface: "FIFA Pro Synthetic 50mm",
    fieldSize: "7v7",
    pricePerHour: "1800",
    hasFloodlights: true,
    hasLocker: true,
    hasParking: true,
  });

  const fetchTurfs = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams();
      if (searchLocation.trim()) params.set("location", searchLocation.trim());
      if (activeSportTab !== "All Turfs") params.set("sport", activeSportTab);
      if (selectedSurface !== "All Surfaces") params.set("surface", selectedSurface);
      if (selectedFieldSize !== "All Sizes") params.set("fieldSize", selectedFieldSize);
      if (selectedMaxPrice) params.set("maxPrice", selectedMaxPrice);
      if (floodlights) params.set("floodlights", "true");
      if (locker) params.set("locker", "true");
      if (parking) params.set("parking", "true");
      if (sortBy) params.set("sort", sortBy);

      const res = await fetch(`${API_URL}/api/v1/turfs?${params.toString()}`);
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to fetch turfs");
      }

      setTurfs(result.data);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not connect to backend."
      );
      setTurfs([]);
    } finally {
      setLoading(false);
    }
  }, [
    searchLocation,
    activeSportTab,
    selectedSurface,
    selectedFieldSize,
    selectedMaxPrice,
    floodlights,
    locker,
    parking,
    sortBy,
  ]);

  useEffect(() => {
    fetchTurfs();
  }, [fetchTurfs]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTurfs();
  };

  const handleFileSelection = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setFormError(null);
    setCompressingImages(true);
    try {
      const selected = Array.from(files).slice(0, 8 - uploadedImages.length);
      const encoded = await Promise.all(selected.map(compressImageFile));
      setUploadedImages((prev) => [...prev, ...encoded].slice(0, 8));
    } catch {
      setFormError("Could not process one of the selected images.");
    } finally {
      setCompressingImages(false);
      e.target.value = "";
    }
  };

  const handleRemoveImage = (index: number) => {
    setUploadedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddTurf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadedImages.length === 0) {
      setFormError("Please upload at least 1 image of the turf field.");
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const res = await fetch(`${API_URL}/api/v1/turfs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newTurf.name,
          location: newTurf.location,
          sport: newTurf.sport,
          surface: newTurf.surface,
          fieldSize: newTurf.fieldSize,
          pricePerHour: Number(newTurf.pricePerHour),
          hasFloodlights: newTurf.hasFloodlights,
          hasLocker: newTurf.hasLocker,
          hasParking: newTurf.hasParking,
          imageUrl: uploadedImages[0],
          images: uploadedImages,
        }),
      });

      const result = await res.json();
      if (!res.ok || !result.success) {
        setFormError(result.message || "Could not create turf record.");
        return;
      }

      setIsAddModalOpen(false);
      setUploadedImages([]);
      setNewTurf({
        name: "",
        location: "",
        sport: "Football (7-a-side)",
        surface: "FIFA Pro Synthetic 50mm",
        fieldSize: "7v7",
        pricePerHour: "1800",
        hasFloodlights: true,
        hasLocker: true,
        hasParking: true,
      });

      await fetchTurfs();
    } catch {
      setFormError("Network error while saving turf record.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetFilters = () => {
    setSearchLocation("");
    setActiveSportTab("All Turfs");
    setSelectedSurface("All Surfaces");
    setSelectedMaxPrice("");
    setSelectedFieldSize("All Sizes");
    setSortBy("newest");
    setFloodlights(false);
    setLocker(false);
    setParking(false);
  };

  return (
    <div className="min-h-screen bg-[#f4fbf7] text-[#1a2e26] font-sans relative overflow-x-hidden">
      <div className="absolute top-0 right-0 w-[550px] h-[550px] bg-[#dcf5e7] rounded-full blur-3xl -z-10 translate-x-1/3 -translate-y-1/3 pointer-events-none opacity-80" />
      <div className="absolute top-64 left-0 w-[450px] h-[450px] bg-[#e3f8ec] rounded-full blur-3xl -z-10 -translate-x-1/3 pointer-events-none opacity-80" />

      {/* TOP NAVBAR */}
      <header className="max-w-7xl mx-auto px-6 py-4">
        <div className="bg-white/95 backdrop-blur-md border border-gray-200/80 rounded-full px-5 py-2.5 flex items-center justify-between shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center text-white font-black text-sm">
              T
            </div>
            <span className="text-xs font-semibold bg-gray-50 border border-gray-200/90 rounded-full px-3.5 py-1.5 text-gray-700">
              Dhaka, Bangladesh
            </span>
          </div>

          <nav className="hidden md:flex items-center space-x-1 text-xs font-medium">
            <span className="bg-black text-white px-4 py-1.5 rounded-full font-semibold">
              Find Turfs
            </span>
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
            <Link
              href="/maps"
              className="text-gray-600 hover:text-black px-3.5 py-1.5 rounded-full transition"
            >
              Maps &amp; Directions
            </Link>
          </nav>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => {
                setFormError(null);
                setIsAddModalOpen(true);
              }}
              className="bg-[#00c06a] hover:bg-[#00ab5e] text-white text-xs font-bold px-4 py-2 rounded-full transition shadow-sm"
            >
              + List a Turf
            </button>
            <div className="flex items-center space-x-2 pl-2 border-l border-gray-200">
              <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center text-[11px] font-bold">
                TP
              </div>
              <div className="hidden lg:block text-left leading-tight">
                <p className="text-xs font-bold text-gray-900">Tasnim</p>
                <p className="text-[10px] text-gray-400">Player Account</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="max-w-5xl mx-auto px-6 pt-6 pb-4 text-center">
        <div className="inline-flex items-center space-x-1.5 bg-[#e4f8ed] border border-[#a3eec5] px-3 py-1 rounded-full text-[11px] font-bold text-[#008f4c] mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00c06a]" />
          <span>REAL-TIME SLOTS &amp; GROUND DISCOVERY</span>
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold text-[#11241b] tracking-tight">
          Search &amp; Book Premium Turfs Near You
        </h1>
        <p className="text-gray-500 text-xs md:text-sm mt-1.5">
          Explore verified football pitches, box cricket arenas, and multi-sport facilities.
        </p>

        <form
          onSubmit={handleSearchSubmit}
          className="mt-6 bg-white border border-[#00c06a]/50 p-2 rounded-full flex flex-col md:flex-row items-center justify-between shadow-[0_8px_30px_rgb(0,0,0,0.04)] max-w-4xl mx-auto"
        >
          <div className="flex-1 w-full md:w-auto px-5 py-1 text-left">
            <p className="text-[9px] uppercase tracking-wider font-extrabold text-[#00c06a]">
              LOCATION / ARENA NAME
            </p>
            <input
              type="text"
              placeholder="Dhanmondi, Banani, Gulshan..."
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
              className="w-full bg-transparent text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none"
            />
          </div>

          <div className="hidden md:block w-[1px] h-8 bg-gray-200" />

          <div className="flex-1 w-full md:w-auto px-5 py-1 text-left">
            <p className="text-[9px] uppercase tracking-wider font-extrabold text-gray-400">
              SPORT TYPE
            </p>
            <select
              value={activeSportTab}
              onChange={(e) => setActiveSportTab(e.target.value)}
              className="w-full bg-transparent text-xs font-semibold text-gray-800 focus:outline-none cursor-pointer"
            >
              <option value="All Turfs">All Sports</option>
              <option value="Football">Football</option>
              <option value="Box Cricket">Box Cricket</option>
              <option value="Badminton">Badminton</option>
              <option value="Tennis">Tennis</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full md:w-auto bg-black hover:bg-gray-800 text-white font-bold text-xs px-8 py-3 rounded-full transition shadow-md mt-2 md:mt-0"
          >
            Search
          </button>
        </form>
      </section>

      {/* FILTER & SORT BAR */}
      <section className="max-w-6xl mx-auto px-6 mt-4">
        <div className="bg-white/90 border border-gray-200/90 rounded-2xl p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div className="flex flex-wrap gap-1.5">
              {["All Turfs", "Football", "Box Cricket", "Badminton", "Tennis"].map(
                (sport) => (
                  <button
                    key={sport}
                    type="button"
                    onClick={() => setActiveSportTab(sport)}
                    className={`text-xs px-3.5 py-1.5 rounded-full font-bold transition ${
                      activeSportTab === sport
                        ? "bg-black text-white shadow-sm"
                        : "bg-white text-gray-600 border border-gray-200 hover:border-gray-400"
                    }`}
                  >
                    {sport}
                  </button>
                )
              )}
            </div>

            <div className="flex items-center space-x-2 text-xs">
              <span className="text-gray-400">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="font-semibold text-gray-800 border border-gray-200 rounded-full px-3 py-1 bg-white focus:outline-none"
              >
                <option value="newest">Newest Added</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedSurface}
                onChange={(e) => setSelectedSurface(e.target.value)}
                className="border border-gray-200 rounded-full px-3 py-1 bg-white text-gray-700 font-medium focus:outline-none"
              >
                <option value="All Surfaces">All Surfaces</option>
                <option value="FIFA Pro Synthetic">FIFA Pro Synthetic</option>
                <option value="AstroTurf">AstroTurf</option>
                <option value="Hybrid Natural Grass">Hybrid Natural Grass</option>
                <option value="Heavy Shockpad Turf">Heavy Shockpad Turf</option>
              </select>

              <select
                value={selectedMaxPrice}
                onChange={(e) => setSelectedMaxPrice(e.target.value)}
                className="border border-gray-200 rounded-full px-3 py-1 bg-white text-gray-700 font-medium focus:outline-none"
              >
                <option value="">Price: Any Price</option>
                <option value="1500">Up to ৳1,500/hr</option>
                <option value="2000">Up to ৳2,000/hr</option>
                <option value="2500">Up to ৳2,500/hr</option>
              </select>

              <select
                value={selectedFieldSize}
                onChange={(e) => setSelectedFieldSize(e.target.value)}
                className="border border-gray-200 rounded-full px-3 py-1 bg-white text-gray-700 font-medium focus:outline-none"
              >
                <option value="All Sizes">Field Size: All</option>
                <option value="5v5">5v5 / 5-a-side</option>
                <option value="7v7">7v7 / 7-a-side</option>
                <option value="9v9">9v9 / Full Pitch</option>
              </select>

              <button
                type="button"
                onClick={() => setFloodlights(!floodlights)}
                className={`flex items-center space-x-1 px-3 py-1 rounded-full border transition ${
                  floodlights
                    ? "bg-[#e5f8ee] border-[#00c06a] text-[#008f4c] font-semibold"
                    : "border-gray-200 text-gray-500 bg-white"
                }`}
              >
                <span>{floodlights ? "✓" : "+"}</span>
                <span>Floodlights</span>
              </button>

              <button
                type="button"
                onClick={() => setLocker(!locker)}
                className={`flex items-center space-x-1 px-3 py-1 rounded-full border transition ${
                  locker
                    ? "bg-[#e5f8ee] border-[#00c06a] text-[#008f4c] font-semibold"
                    : "border-gray-200 text-gray-500 bg-white"
                }`}
              >
                <span>{locker ? "✓" : "+"}</span>
                <span>Shower / Locker</span>
              </button>

              <button
                type="button"
                onClick={() => setParking(!parking)}
                className={`flex items-center space-x-1 px-3 py-1 rounded-full border transition ${
                  parking
                    ? "bg-[#e5f8ee] border-[#00c06a] text-[#008f4c] font-semibold"
                    : "border-gray-200 text-gray-500 bg-white"
                }`}
              >
                <span>{parking ? "✓" : "+"}</span>
                <span>Free Parking</span>
              </button>
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="text-gray-400 hover:text-gray-700 text-xs underline font-medium"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </section>

      {/* MAIN LISTING CONTENT */}
      <main className="max-w-6xl mx-auto px-6 pt-8 pb-20">
        {errorMsg && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs font-semibold">
            ⚠️ {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg md:text-xl font-extrabold text-[#11241b]">
                Available Turf Pitches in Dhaka
              </h2>
              <span className="text-[11px] font-bold bg-[#e3f7ed] text-[#008f4c] border border-[#a4ecc6] px-2.5 py-0.5 rounded-full">
                {turfs.length} available
              </span>
            </div>
            <p className="text-gray-400 text-xs mt-0.5">
              Click any turf card to view all field photos and full venue details.
            </p>
          </div>

          <button
            onClick={() => {
              setFormError(null);
              setIsAddModalOpen(true);
            }}
            className="bg-black hover:bg-gray-800 text-white font-bold text-xs px-4 py-2 rounded-full transition shadow-sm"
          >
            + Add Turf Record
          </button>
        </div>

        {loading ? (
          <div className="bg-white border border-gray-200 rounded-2xl py-16 text-center text-xs text-gray-500">
            Loading turf records from backend...
          </div>
        ) : turfs.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl py-16 px-6 text-center">
            <p className="text-sm font-bold text-gray-800">
              No matching turf records found.
            </p>
            <p className="text-xs text-gray-400 mt-1 mb-4">
              Reset filters or add a new turf record.
            </p>
            <div className="flex justify-center space-x-3">
              <button
                onClick={resetFilters}
                className="border border-gray-200 text-gray-700 text-xs font-semibold px-4 py-2 rounded-full hover:bg-gray-50"
              >
                Reset Filters
              </button>
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="bg-[#00c06a] hover:bg-[#00ab5e] text-white text-xs font-bold px-4 py-2 rounded-full"
              >
                + Add Turf Record
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {turfs.map((turf) => {
              const pitchType = getPitchType(turf.sport);
              const gallery =
                turf.images && turf.images.length > 0
                  ? turf.images
                  : turf.imageUrl
                  ? [turf.imageUrl]
                  : [];
              const coverImage = gallery[0] || null;

              return (
                <div
                  key={turf.id}
                  className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  {/* Clickable Image Header -> Opens Turf Gallery Page */}
                  <Link
                    href={`/turfs/${turf.id}`}
                    className="relative h-44 bg-[#1b6b3e] p-3 flex flex-col justify-between overflow-hidden group"
                  >
                    {coverImage ? (
                      <>
                        <img
                          src={coverImage}
                          alt={turf.name}
                          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/45" />
                      </>
                    ) : (
                      <>
                        {pitchType === "football" && (
                          <div className="absolute inset-2 border-2 border-white/40 rounded flex items-center justify-between">
                            <div className="w-8 h-16 border-r-2 border-y-2 border-white/40" />
                            <div className="h-full w-[2px] bg-white/40 flex items-center justify-center">
                              <div className="w-14 h-14 rounded-full border-2 border-white/40" />
                            </div>
                            <div className="w-8 h-16 border-l-2 border-y-2 border-white/40" />
                          </div>
                        )}
                        {pitchType === "cricket" && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-20 h-full bg-[#c08d58] border-x border-white/30 flex flex-col justify-between py-2">
                              <div className="w-full h-1 bg-white/80" />
                              <div className="w-full h-1 bg-white/80" />
                            </div>
                          </div>
                        )}
                        {pitchType === "court" && (
                          <div className="absolute inset-3 border-2 border-white/50 flex flex-col justify-between">
                            <div className="w-full h-1/2 border-b-2 border-white/50" />
                            <div className="absolute top-0 bottom-0 left-1/2 w-[2px] bg-white/50" />
                          </div>
                        )}
                      </>
                    )}

                    <div className="relative z-10 flex items-center justify-between">
                      <div className="flex items-center space-x-1.5">
                        <span className="bg-black/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                          ★ Featured
                        </span>
                        <span className="bg-[#00c06a] text-black text-[10px] font-bold px-2 py-0.5 rounded-full">
                          ⚡ Instant
                        </span>
                      </div>

                      <span className="bg-white/95 text-gray-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-sm">
                        ★ {turf.rating} ({turf.reviewCount})
                      </span>
                    </div>

                    <div className="relative z-10 flex justify-end">
                      {gallery.length > 1 && (
                        <span className="bg-black/75 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                          📷 {gallery.length} photos
                        </span>
                      )}
                    </div>
                  </Link>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <Link
                        href={`/turfs/${turf.id}`}
                        className="text-base font-extrabold text-[#11241b] hover:text-[#008f4c] transition"
                      >
                        {turf.name}
                      </Link>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {turf.location}
                        {turf.fieldSize ? ` • ${turf.fieldSize}` : ""}
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                        <span className="text-[10px] font-bold bg-[#eaf8f0] text-[#008f4c] px-2 py-0.5 rounded">
                          {turf.sport}
                        </span>
                        {turf.surface && (
                          <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded">
                            {turf.surface}
                          </span>
                        )}
                      </div>

                      <p className="text-[10px] text-gray-400 mt-2">
                        Amenities:{" "}
                        {[
                          turf.hasFloodlights && "Floodlights",
                          turf.hasLocker && "Shower / Locker",
                          turf.hasParking && "Free Parking",
                        ]
                          .filter(Boolean)
                          .join(" • ") || "Standard Facilities"}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                      <div>
                        <span className="text-lg font-black text-gray-900">
                          ৳{turf.pricePerHour.toLocaleString()}
                        </span>
                        <span className="text-[10px] text-gray-400"> / hour</span>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Link
                          href={`/maps?turfId=${turf.id}`}
                          className="text-xs font-semibold text-[#008f4c] hover:underline px-2 py-1.5"
                        >
                          📍 Map
                        </Link>
                        <Link
                          href={`/turfs/${turf.id}`}
                          className="text-xs font-semibold text-gray-700 hover:text-black px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 transition"
                        >
                          Details
                        </Link>
                        <Link
                          href={`/bookings?turfId=${turf.id}`}
                          className="text-xs font-bold bg-black hover:bg-gray-800 text-white px-3.5 py-1.5 rounded-lg transition shadow-sm"
                        >
                          Book Slot
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* ADD TURF MODAL WITH MULTI-IMAGE UPLOAD */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 my-8">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-extrabold text-gray-900">
                Add Real Turf Record
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-gray-400 hover:text-black font-bold text-lg"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="mb-3 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-xl text-xs font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleAddTurf} className="space-y-3">
              {/* Image Upload Box */}
              <div>
                <label className="text-xs font-bold text-gray-700">
                  Turf Photos (Upload 1 or more images)
                </label>
                <label className="mt-1 flex flex-col items-center justify-center border-2 border-dashed border-[#9be3bd] bg-[#f4fbf7] hover:bg-[#eaf8f0] rounded-2xl p-4 cursor-pointer transition">
                  <span className="text-xs font-bold text-[#008f4c]">
                    {compressingImages
                      ? "Processing images..."
                      : "+ Choose Field Images (JPG, PNG, WEBP)"}
                  </span>
                  <span className="text-[10px] text-gray-400 mt-0.5">
                    First image becomes the cover photo on the grid (max 8 photos)
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileSelection}
                    className="hidden"
                  />
                </label>

                {uploadedImages.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 mt-2.5">
                    {uploadedImages.map((src, idx) => (
                      <div
                        key={idx}
                        className="relative h-16 rounded-xl overflow-hidden border border-gray-200"
                      >
                        <img
                          src={src}
                          alt={`Upload ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {idx === 0 && (
                          <span className="absolute bottom-0.5 left-0.5 bg-[#00c06a] text-white text-[8px] font-bold px-1.5 py-0.5 rounded">
                            Cover
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="absolute top-0.5 right-0.5 bg-black/75 text-white w-4 h-4 rounded-full text-[9px] flex items-center justify-center"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700">Turf Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. TurfOn Prime Arena"
                  value={newTurf.name}
                  onChange={(e) => setNewTurf({ ...newTurf, name: e.target.value })}
                  className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#00c06a]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700">Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Banani Block D, Rd 11"
                  value={newTurf.location}
                  onChange={(e) => setNewTurf({ ...newTurf, location: e.target.value })}
                  className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#00c06a]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700">Sport</label>
                  <select
                    value={newTurf.sport}
                    onChange={(e) => setNewTurf({ ...newTurf, sport: e.target.value })}
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                  >
                    <option value="Football (7-a-side)">Football (7-a-side)</option>
                    <option value="Football (5-a-side)">Football (5-a-side)</option>
                    <option value="Box Cricket">Box Cricket</option>
                    <option value="Badminton">Badminton</option>
                    <option value="Tennis">Tennis</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700">Field Size</label>
                  <select
                    value={newTurf.fieldSize}
                    onChange={(e) => setNewTurf({ ...newTurf, fieldSize: e.target.value })}
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                  >
                    <option value="5v5">5v5</option>
                    <option value="7v7">7v7</option>
                    <option value="9v9">9v9</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700">Surface</label>
                  <select
                    value={newTurf.surface}
                    onChange={(e) => setNewTurf({ ...newTurf, surface: e.target.value })}
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                  >
                    <option value="FIFA Pro Synthetic 50mm">FIFA Pro Synthetic 50mm</option>
                    <option value="AstroTurf Pro">AstroTurf Pro</option>
                    <option value="Hybrid Natural Grass">Hybrid Natural Grass</option>
                    <option value="Heavy Shockpad Turf">Heavy Shockpad Turf</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700">
                    Price / Hour (৳)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newTurf.pricePerHour}
                    onChange={(e) =>
                      setNewTurf({ ...newTurf, pricePerHour: e.target.value })
                    }
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#00c06a]"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-4 pt-1 text-xs">
                <label className="flex items-center space-x-1.5">
                  <input
                    type="checkbox"
                    checked={newTurf.hasFloodlights}
                    onChange={(e) =>
                      setNewTurf({ ...newTurf, hasFloodlights: e.target.checked })
                    }
                    className="accent-[#00c06a]"
                  />
                  <span>Floodlights</span>
                </label>
                <label className="flex items-center space-x-1.5">
                  <input
                    type="checkbox"
                    checked={newTurf.hasLocker}
                    onChange={(e) =>
                      setNewTurf({ ...newTurf, hasLocker: e.target.checked })
                    }
                    className="accent-[#00c06a]"
                  />
                  <span>Locker</span>
                </label>
                <label className="flex items-center space-x-1.5">
                  <input
                    type="checkbox"
                    checked={newTurf.hasParking}
                    onChange={(e) =>
                      setNewTurf({ ...newTurf, hasParking: e.target.checked })
                    }
                    className="accent-[#00c06a]"
                  />
                  <span>Parking</span>
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-500 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || compressingImages}
                  className="px-5 py-2 text-xs font-bold bg-[#00c06a] hover:bg-[#00ab5e] disabled:bg-gray-300 text-white rounded-xl shadow-sm"
                >
                  {submitting ? "Saving..." : "Save Turf Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}