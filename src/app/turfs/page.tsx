"use client";

import React, { useState, useEffect } from "react";

interface Turf {
  id: string;
  name: string;
  location: string;
  distance?: string;
  sport: string;
  surface: string;
  pricePerHour: number;
  rating: number;
  reviewCount: number;
  featured?: boolean;
  instant?: boolean;
  type: "football";
  amenities: string;
  nextAvailable: string;
}


const initialTurfs: Turf[] = [
  {
    id: "1",
    name: "TurfOn Prime Arena",
    location: "Banani Block D, Rd 11",
    distance: "1.2 km away",
    sport: "Football (7-a-side)",
    surface: "FIFA Pro Synthetic 50mm",
    pricePerHour: 45,
    rating: 4.9,
    reviewCount: 142,
    featured: true,
    instant: true,
    type: "football",
    amenities: "Floodlights • Showers • Parking • Water",
    nextAvailable: "Today, 7:00 PM - 8:00 PM",
  },
  {
    id: "2",
    name: "Skyline Rooftop Arena",
    location: "Dhanmondi 27",
    distance: "2.4 km away",
    sport: "Football & Cricket",
    surface: "AstroTurf Pro Enclosure",
    pricePerHour: 55,
    rating: 4.8,
    reviewCount: 98,
    featured: true,
    instant: true,
    type: "football",
    amenities: "Floodlights • Rooftop Cafe • Locker",
    nextAvailable: "Today, 8:00 PM - 9:00 PM",
  },
  {
    id: "3",
    name: "Green Kickers Turf Club",
    location: "Uttara Sector 3",
    distance: "3.1 km away",
    sport: "Football (5-a-side)",
    surface: "Hybrid Natural Grass",
    pricePerHour: 32,
    rating: 4.7,
    reviewCount: 110,
    featured: false,
    instant: false,
    type: "football",
    amenities: "Floodlights • Parking • First Aid",
    nextAvailable: "Tomorrow, 6:00 AM - 7:00 AM",
  },
  {
    id: "4",
    name: "The Box Arena - Football",
    location: "Gulshan 1, South Ave",
    distance: "1.8 km away",
    sport: "Football (5-a-side)",
    surface: "Heavy Shockpad Turf",
    pricePerHour: 40,
    rating: 4.9,
    reviewCount: 90,
    featured: true,
    instant: true,
    type: "football",
    amenities: "Floodlights • Parking • First Aid",
    nextAvailable: "Today, 9:00 PM - 10:00 PM",
  },
  {
    id: "5",
    name: "Velocity Sports Hub",
    location: "Mirpur 2 Ring Rd",
    distance: "5.0 km away",
    sport: "Football & Tennis",
    surface: "FIFA 2-Star Synthetic",
    pricePerHour: 30,
    rating: 4.6,
    reviewCount: 175,
    featured: false,
    instant: true,
    type: "football",
    amenities: "Floodlights • Pavilion • Parking",
    nextAvailable: "Today, 6:00 PM - 7:00 PM",
  },
  {
    id: "6",
    name: "Oasis Multi-Sport Complex",
    location: "Mohakhali DOHS",
    distance: "2.8 km away",
    sport: "Football (7-a-side)",
    surface: "BWF Standard Synthetic",
    pricePerHour: 50,
    rating: 5.0,
    reviewCount: 94,
    featured: true,
    instant: true,
    type: "football",
    amenities: "AC Players Lounge • Hot Showers",
    nextAvailable: "Today, 7:00 PM - 8:00 PM",
  },
];

export default function TurfSearchListing() {
  const [turfs, setTurfs] = useState<Turf[]>(initialTurfs);
  const [activeSportTab, setActiveSportTab] = useState("All Turfs");
  const [searchLocation, setSearchLocation] = useState("");
  const [floodlights, setFloodlights] = useState(true);
  const [locker, setLocker] = useState(true);
  const [parking, setParking] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTurf, setNewTurf] = useState({
    name: "",
    location: "",
    sport: "Football (7-a-side)",
    surface: "FIFA Pro Synthetic",
    pricePerHour: "",
    type: "football" as "football",
  });

  // Try fetching backend records from the API if available
  useEffect(() => {
    fetch("/api/turfs")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          // Merge API data with Figma design fields
          const formatted = data.map((t: any, index: number) => ({
            id: t.id,
            name: t.name,
            location: t.location,
            distance: `${(1.2 + index * 0.7).toFixed(1)} km away`,
            sport: t.sport,
            surface: t.surface || "Synthetic Turf",
            pricePerHour: t.pricePerHour,
            rating: t.rating || 4.8,
            reviewCount: t.reviewCount || 100,
            featured: index % 2 === 0,
            instant: true,
            type: t.sport.toLowerCase().includes("cricket")
              ? "cricket"
              : t.sport.toLowerCase().includes("badminton")
              ? "court"
              : "football",
            amenities: "Floodlights • Showers • Parking",
            nextAvailable: "Today, 7:00 PM - 8:00 PM",
          }));
          setTurfs(formatted as any);
        }
      })
      .catch(() => {});
  }, []);

  // Filter logic
  const filteredTurfs = turfs.filter((turf) => {
    const matchesLocation =
      searchLocation === "" ||
      turf.location.toLowerCase().includes(searchLocation.toLowerCase()) ||
      turf.name.toLowerCase().includes(searchLocation.toLowerCase());

    const matchesSport =
      activeSportTab === "All Turfs" ||
      turf.sport.toLowerCase().includes(activeSportTab.toLowerCase());

    return matchesLocation && matchesSport;
  });

  // Handle adding new turf
  const handleAddTurf = async (e: React.FormEvent) => {
    e.preventDefault();
    const created: Turf = {
      id: String(Date.now()),
      name: newTurf.name,
      location: newTurf.location,
      distance: "1.5 km away",
      sport: newTurf.sport,
      surface: newTurf.surface,
      pricePerHour: parseFloat(newTurf.pricePerHour) || 40,
      rating: 4.9,
      reviewCount: 1,
      featured: true,
      instant: true,
      type: "football" as "football",
      amenities: "Floodlights • Showers • Free Parking",
      nextAvailable: "Today, 8:00 PM - 9:00 PM",
    };

    // Save to local state
    setTurfs([created, ...turfs]);
    setIsModalOpen(false);

    // Also push to API backend if connected
    try {
      await fetch("/api/turfs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newTurf.name,
          location: newTurf.location,
          sport: newTurf.sport,
          surface: newTurf.surface,
          pricePerHour: parseFloat(newTurf.pricePerHour),
          hasFloodlights: true,
          hasParking: true,
        }),
      });
    } catch (err) {}
  };

  return (
    <div className="min-h-screen bg-[#f4fbf7] text-[#1a2e26] font-sans relative overflow-x-hidden">
      {/* Background Organic Green Shapes */}
      <div className="absolute top-0 right-0 w-[550px] h-[550px] bg-[#dcf5e7] rounded-full blur-3xl -z-10 translate-x-1/3 -translate-y-1/3 pointer-events-none opacity-80" />
      <div className="absolute top-64 left-0 w-[450px] h-[450px] bg-[#e3f8ec] rounded-full blur-3xl -z-10 -translate-x-1/3 pointer-events-none opacity-80" />

      {/* TOP NAVBAR */}
      <header className="max-w-7xl mx-auto px-6 py-4">
        <div className="bg-white/95 backdrop-blur-md border border-gray-200/80 rounded-full px-5 py-2.5 flex items-center justify-between shadow-sm">
          {/* Logo & Location Dropdown */}
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center text-white font-black text-sm">
              T
            </div>
            <button className="flex items-center space-x-1.5 text-xs font-semibold bg-gray-50 border border-gray-200/90 rounded-full px-3.5 py-1.5 text-gray-700 hover:bg-gray-100 transition">
              <span>Dhanmondi, Dhaka</span>
              <span className="text-[10px] text-gray-500">▼</span>
            </button>
          </div>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center space-x-1 text-xs font-medium">
            <button className="bg-black text-white px-4 py-1.5 rounded-full font-semibold">
              Find Turfs
            </button>
            <button className="text-gray-600 hover:text-black px-3.5 py-1.5 rounded-full transition">
              Tournaments
            </button>
            <button className="text-gray-600 hover:text-black px-3.5 py-1.5 rounded-full transition">
              My Bookings
            </button>
            <button className="text-gray-600 hover:text-black px-3.5 py-1.5 rounded-full transition">
              Community
            </button>
          </nav>

          {/* Right Action & Profile */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-[#00c06a] hover:bg-[#00ab5e] text-white text-xs font-bold px-4 py-2 rounded-full transition shadow-sm flex items-center space-x-1"
            >
              <span>+ List a Turf</span>
            </button>
            <div className="flex items-center space-x-2 pl-1 border-l border-gray-200">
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
        {/* Real-time badge */}
        <div className="inline-flex items-center space-x-1.5 bg-[#e4f8ed] border border-[#a3eec5] px-3 py-1 rounded-full text-[11px] font-bold text-[#008f4c] mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00c06a]" />
          <span>REAL-TIME SLOTS & GROUND DISCOVERY</span>
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold text-[#11241b] tracking-tight">
          Search & Book Premium Turfs Near You
        </h1>
        <p className="text-gray-500 text-xs md:text-sm mt-1.5 font-normal">
          Explore verified football pitches and sport facilities.
        </p>

        {/* Big Search Pill Bar */}
        <div className="mt-6 bg-white border border-[#00c06a]/50 p-2 rounded-full flex flex-col md:flex-row items-center justify-between shadow-[0_8px_30px_rgb(0,0,0,0.04)] max-w-4xl mx-auto">
          {/* Location field */}
          <div className="flex-1 w-full md:w-auto px-5 py-1 text-left flex items-center justify-between">
            <div>
              <p className="text-[9px] uppercase tracking-wider font-extrabold text-[#00c06a]">
                LOCATION / NEIGHBORHOOD
              </p>
              <input
                type="text"
                placeholder="Dhanmondi, Banani, Gulshan..."
                value={searchLocation}
                onChange={(e) => setSearchLocation(e.target.value)}
                className="w-full bg-transparent text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none"
              />
            </div>
            <button className="text-[10px] font-bold text-[#009b55] bg-[#ebfbf3] hover:bg-[#d6f6e5] px-2.5 py-1 rounded-full transition ml-2 whitespace-nowrap">
              Near Me
            </button>
          </div>

          <div className="hidden md:block w-[1px] h-8 bg-gray-200" />

          {/* Sport dropdown */}
          <div className="flex-1 w-full md:w-auto px-5 py-1 text-left">
            <p className="text-[9px] uppercase tracking-wider font-extrabold text-gray-400">
              SPORT TYPE
            </p>
            <div className="flex items-center justify-between text-xs font-semibold text-gray-800 cursor-pointer">
              <span>Football (5v5 & 7v7)</span>
              <span className="text-[10px] text-gray-400">▼</span>
            </div>
          </div>

          <div className="hidden md:block w-[1px] h-8 bg-gray-200" />

          {/* Date & Time Slot */}
          <div className="flex-1 w-full md:w-auto px-5 py-1 text-left">
            <p className="text-[9px] uppercase tracking-wider font-extrabold text-gray-400">
              DATE & TIME SLOT
            </p>
            <div className="flex items-center justify-between text-xs font-semibold text-gray-800 cursor-pointer">
              <span>Today, Evening (6–8 PM)</span>
              <span className="text-[10px] text-gray-400">▼</span>
            </div>
          </div>

          {/* Search Button */}
          <button className="w-full md:w-auto bg-black hover:bg-gray-800 text-white font-bold text-xs px-8 py-3 rounded-full transition shadow-md mt-2 md:mt-0">
            Search
          </button>
        </div>
      </section>

      {/* FILTER & SORT BAR */}
      <section className="max-w-6xl mx-auto px-6 mt-4">
        <div className="bg-white/80 border border-gray-200/90 rounded-2xl p-4 shadow-sm">
          {/* Top Row: Categories and Sort */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div className="flex flex-wrap gap-1.5">
              {[
                { name: "All Turfs", count: turfs.length },
                { name: "Football", count: turfs.length },
              ].map((tab) => (
                <button
                  key={tab.name}
                  onClick={() => setActiveSportTab(tab.name)}
                  className={`text-xs px-3.5 py-1.5 rounded-full font-bold transition flex items-center space-x-1 ${
                    activeSportTab === tab.name
                      ? "bg-black text-white shadow-sm"
                      : "bg-white text-gray-600 border border-gray-200 hover:border-gray-400"
                  }`}
                >
                  <span>{tab.name}</span>
                  <span className="text-[10px] opacity-70">({tab.count})</span>
                </button>
              ))}
            </div>

            <div className="flex items-center space-x-2 text-xs">
              <span className="text-gray-400">Sort by:</span>
              <button className="font-semibold text-gray-800 border border-gray-200 rounded-full px-3 py-1 bg-white hover:bg-gray-50 flex items-center space-x-1">
                <span>Nearest Distance</span>
                <span className="text-[10px] text-gray-400">▼</span>
              </button>
            </div>
          </div>

          {/* Bottom Row: Secondary Filters & Checkbox Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button className="border border-gray-200 rounded-full px-3 py-1 bg-white text-gray-700 font-medium hover:bg-gray-50">
                All Surfaces ▼
              </button>
              <button className="border border-gray-200 rounded-full px-3 py-1 bg-white text-gray-700 font-medium hover:bg-gray-50">
                Price: Any Price ▼
              </button>
              <button className="border border-gray-200 rounded-full px-3 py-1 bg-white text-gray-700 font-medium hover:bg-gray-50">
                Field Size: 5v5 / 7v7 ▼
              </button>

              {/* Checkbox Pills */}
              <button
                onClick={() => setFloodlights(!floodlights)}
                className={`flex items-center space-x-1 px-3 py-1 rounded-full border transition ${
                  floodlights
                    ? "bg-[#e5f8ee] border-[#00c06a] text-[#008f4c] font-semibold"
                    : "border-gray-200 text-gray-500 bg-white"
                }`}
              >
                <span>✓</span>
                <span>Floodlights</span>
              </button>

              <button
                onClick={() => setLocker(!locker)}
                className={`flex items-center space-x-1 px-3 py-1 rounded-full border transition ${
                  locker
                    ? "bg-[#e5f8ee] border-[#00c06a] text-[#008f4c] font-semibold"
                    : "border-gray-200 text-gray-500 bg-white"
                }`}
              >
                <span>✓</span>
                <span>Shower / Locker</span>
              </button>

              <button
                onClick={() => setParking(!parking)}
                className={`flex items-center space-x-1 px-3 py-1 rounded-full border transition ${
                  parking
                    ? "bg-[#e5f8ee] border-[#00c06a] text-[#008f4c] font-semibold"
                    : "border-gray-200 text-gray-500 bg-white"
                }`}
              >
                <span>✓</span>
                <span>Free Parking</span>
              </button>
            </div>

            <button
              onClick={() => {
                setActiveSportTab("All Turfs");
                setSearchLocation("");
                setFloodlights(true);
                setLocker(true);
                setParking(true);
              }}
              className="text-gray-400 hover:text-gray-700 text-xs underline font-medium"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </section>

      {/* MAIN LISTING CONTENT */}
      <main className="max-w-6xl mx-auto px-6 pt-8 pb-20">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg md:text-xl font-extrabold text-[#11241b]">
                Available Turf Pitches in Dhaka
              </h2>
              <span className="text-[11px] font-bold bg-[#e3f7ed] text-[#008f4c] border border-[#a4ecc6] px-2 py-0.5 rounded-full">
                {filteredTurfs.length} available
              </span>
            </div>
            <p className="text-gray-400 text-xs mt-0.5">
              Verified facilities with instant online slot booking and accurate GPS distance calculation.
            </p>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-black hover:bg-gray-800 text-white font-bold text-xs px-4 py-2 rounded-full transition shadow-sm flex items-center space-x-1"
          >
            <span>+ Add Turf Record</span>
          </button>
        </div>

        {/* CARDS GRID (3 Columns) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTurfs.map((turf) => (
            <div
              key={turf.id}
              className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              {/* Top Graphic: Realistic Pitch Illustration */}
              <div className="relative h-44 bg-[#1b6b3e] p-3 flex flex-col justify-between overflow-hidden">
                {/* Visual Field Lines depending on type */}
                {turf.type === "football" && (
                  <div className="absolute inset-2 border-2 border-white/40 rounded flex items-center justify-between">
                    {/* Left goal box */}
                    <div className="w-8 h-16 border-r-2 border-y-2 border-white/40" />
                    {/* Center circle & line */}
                    <div className="h-full w-[2px] bg-white/40 flex items-center justify-center">
                      <div className="w-14 h-14 rounded-full border-2 border-white/40" />
                    </div>
                    {/* Right goal box */}
                    <div className="w-8 h-16 border-l-2 border-y-2 border-white/40" />
                  </div>
                )}

                {/* Overlaid Badges */}
                <div className="relative z-10 flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    {turf.featured && (
                      <span className="bg-black/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-1">
                        <span>★</span>
                        <span>Featured</span>
                      </span>
                    )}
                    {turf.instant && (
                      <span className="bg-[#00c06a] text-black text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-0.5">
                        <span>⚡</span>
                        <span>Instant</span>
                      </span>
                    )}
                  </div>

                  <span className="bg-white/95 text-gray-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-sm">
                    ★ {turf.rating} ({turf.reviewCount})
                  </span>
                </div>

                <div className="relative z-10" />
              </div>

              {/* Turf Content */}
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-[#11241b]">
                    {turf.name}
                  </h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {turf.location} • <span className="text-gray-500 font-medium">{turf.distance}</span>
                  </p>

                  {/* Sport & Surface Pills */}
                  <div className="flex items-center space-x-1.5 mt-2.5">
                    <span className="text-[10px] font-bold bg-[#eaf8f0] text-[#008f4c] px-2 py-0.5 rounded">
                      {turf.sport}
                    </span>
                    <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded">
                      {turf.surface}
                    </span>
                  </div>

                  {/* Amenities */}
                  <p className="text-[10px] text-gray-400 mt-2">
                    Amenities: {turf.amenities}
                  </p>

                  {/* Next Available Slot */}
                  <p className="text-[11px] font-bold text-[#009b55] mt-2">
                    Next Available: {turf.nextAvailable}
                  </p>
                </div>

                {/* Card Footer: Pricing & Action Buttons */}
                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                  <div>
                    <div className="flex items-baseline space-x-1">
                      <span className="text-lg font-black text-gray-900">
                        ${turf.pricePerHour}
                      </span>
                      <span className="text-[10px] text-gray-400">/ hour</span>
                    </div>
                    <p className="text-[9px] text-gray-400">
                      ~ ৳{(turf.pricePerHour * 110).toLocaleString()}/hr
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button className="text-xs font-semibold text-gray-700 hover:text-black px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                      Details
                    </button>
                    <button className="text-xs font-bold bg-black hover:bg-gray-800 text-white px-3.5 py-1.5 rounded-lg transition shadow-sm">
                      Book Slot
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* POPUP MODAL: Add Turf Record */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-extrabold text-gray-900">
                Add Real Turf Record
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-black font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddTurf} className="space-y-3.5">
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
                <label className="text-xs font-bold text-gray-700">Location / Neighborhood</label>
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
                  <label className="text-xs font-bold text-gray-700">Sport Type</label>
                  <select
                    value={newTurf.sport}
                    onChange={(e) => setNewTurf({ ...newTurf, sport: e.target.value })}
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                  >
                    <option value="Football (7-a-side)">Football (7-a-side)</option>
                    <option value="Football (5-a-side)">Football (5-a-side)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700">Pitch Style</label>
                  <select
                    value={newTurf.type}
                    onChange={(e) =>
                      setNewTurf({
                        ...newTurf,
                        type: e.target.value as "football",
                      })
                    }
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                  >
                    <option value="football">Football Pitch</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700">Price / Hour ($)</label>
                <input
                  type="number"
                  required
                  placeholder="45"
                  value={newTurf.pricePerHour}
                  onChange={(e) =>
                    setNewTurf({ ...newTurf, pricePerHour: e.target.value })
                  }
                  className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#00c06a]"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-500 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-[#00c06a] hover:bg-[#00ab5e] text-white rounded-xl shadow-sm"
                >
                  Save Turf Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}