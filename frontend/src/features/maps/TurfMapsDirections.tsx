"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import TurfonNavbar from "@/components/TurfonNavbar";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";

interface TurfLocation {
  id: string;
  name: string;
  location: string;
  sport: string;
  pricePerHour: number;
  rating: number;
  latitude: number | null;
  longitude: number | null;
}

interface DirectionStep {
  stepNumber: number;
  instruction: string;
  distanceText: string;
  durationText: string;
}

interface DirectionsResult {
  provider: "MAPBOX_DIRECTIONS_API";
  origin: string;
  mode: "driving" | "walking" | "cycling";
  route: {
    summary: string;
    distanceText: string;
    durationText: string;
    startAddress: string;
    endAddress: string;
    startLocation: { lat: number; lng: number };
    endLocation: { lat: number; lng: number };
    geometry: {
      type: "LineString";
      coordinates: Array<[number, number]>;
    };
    steps: DirectionStep[];
  };
}

export default function TurfMapsDirections() {
  const searchParams = useSearchParams();
  const initialTurfId = searchParams.get("turfId");

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);

  const [turfs, setTurfs] = useState<TurfLocation[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTurfId, setSelectedTurfId] = useState("");

  const [origin, setOrigin] = useState("BRAC University, Merul Badda, Dhaka");
  const [mode, setMode] = useState<"driving" | "walking" | "cycling">("driving");
  const [directions, setDirections] = useState<DirectionsResult | null>(null);

  const [loadingTurfs, setLoadingTurfs] = useState(true);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 1. Fetch real turf locations from Fastify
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

  // 2. Initialize Mapbox GL JS map once
  useEffect(() => {
    if (!mapContainerRef.current || !MAPBOX_TOKEN) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;
    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [90.4125, 23.8103], // Dhaka [lng, lat]
      zoom: 12,
    });

    map.addControl(new mapboxgl.NavigationControl(), "top-right");
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // 3. Render markers & fly to selected turf or route
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear previous markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // Add markers for all geocoded turfs
    turfs.forEach((t) => {
      if (t.latitude !== null && t.longitude !== null) {
        const isSelected = t.id === selectedTurfId;
        const marker = new mapboxgl.Marker({
          color: isSelected ? "#00c06a" : "#11241b",
        })
          .setLngLat([t.longitude, t.latitude])
          .setPopup(
            new mapboxgl.Popup({ offset: 25 }).setHTML(
              `<strong>${t.name}</strong><br/><span style="font-size:11px">${t.location}</span>`
            )
          )
          .addTo(map);
        markersRef.current.push(marker);
      }
    });

    // If directions route exists, draw route line and fit bounds
    const drawRoute = () => {
      if (map.getLayer("turfon-route-line")) {
        map.removeLayer("turfon-route-line");
      }
      if (map.getSource("turfon-route")) {
        map.removeSource("turfon-route");
      }

      if (directions?.route?.geometry) {
        map.addSource("turfon-route", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: directions.route.geometry,
          },
        });

        map.addLayer({
          id: "turfon-route-line",
          type: "line",
          source: "turfon-route",
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": "#00c06a",
            "line-width": 5,
          },
        });

        // Add origin marker
        const originMarker = new mapboxgl.Marker({ color: "#2563eb" })
          .setLngLat([
            directions.route.startLocation.lng,
            directions.route.startLocation.lat,
          ])
          .setPopup(new mapboxgl.Popup().setText("Your Starting Point"))
          .addTo(map);
        markersRef.current.push(originMarker);

        // Fit map to full route
        const bounds = new mapboxgl.LngLatBounds();
        directions.route.geometry.coordinates.forEach((coord) =>
          bounds.extend(coord)
        );
        map.fitBounds(bounds, { padding: 50 });
      } else if (
        selectedTurf &&
        selectedTurf.latitude !== null &&
        selectedTurf.longitude !== null
      ) {
        map.flyTo({
          center: [selectedTurf.longitude, selectedTurf.latitude],
          zoom: 14,
        });
      }
    };

    if (map.isStyleLoaded()) {
      drawRoute();
    } else {
      map.once("load", drawRoute);
    }
  }, [turfs, selectedTurfId, selectedTurf, directions]);

  // 4. Request Mapbox Directions from Fastify backend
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
      // Refresh turf list so newly cached lat/lng coordinates appear on markers
      await fetchTurfs();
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

  return (
    <div className="min-h-screen bg-[#f4fbf7] text-[#11241b] pb-16">
      <TurfonNavbar activeTab="maps" badgeText="Mapbox Maps & Directions" />

      <main className="max-w-7xl mx-auto px-6 space-y-5">
        {/* Header Banner */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
          <div>
            <div className="inline-flex items-center space-x-1.5 bg-[#e4f8ed] border border-[#a3eec5] px-2.5 py-0.5 rounded-full text-[10px] font-bold text-[#008f4c] mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00c06a]" />
              <span>MAPBOX GL &amp; DIRECTIONS API • LIVE ROUTE FINDER</span>
            </div>
            <h1 className="text-xl font-extrabold text-[#11241b]">
              Turf Locations &amp; Turn-by-Turn Directions
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Interactive Mapbox pins and real-time driving, walking, or cycling routes.
            </p>
          </div>

          {selectedTurf && (
            <Link
              href={`/bookings?turfId=${selectedTurf.id}`}
              className="bg-black hover:bg-gray-800 text-white text-xs font-bold px-5 py-2.5 rounded-full transition"
            >
              Book Slot at {selectedTurf.name} →
            </Link>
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

          {/* RIGHT: Interactive Mapbox GL Map + Directions */}
          <div className="lg:col-span-8 space-y-5">
            <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
              {!MAPBOX_TOKEN ? (
                <div className="h-72 flex items-center justify-center bg-gray-100 text-xs text-red-600 font-semibold p-6 text-center">
                  Add NEXT_PUBLIC_MAPBOX_TOKEN to frontend/.env.local and restart Next.js to display the interactive Mapbox map.
                </div>
              ) : (
                <div ref={mapContainerRef} className="h-80 md:h-96 w-full" />
              )}
              <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-100 flex flex-wrap justify-between items-center text-[11px] text-gray-500">
                <span>
                  Selected Pin: <strong>{selectedTurf?.name || "Dhaka"}</strong> (
                  {selectedTurf?.location || "Select a turf"})
                </span>
                <span>Powered by Mapbox</span>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-extrabold text-gray-900">
                Get Mapbox Directions to {selectedTurf?.name || "Turf"}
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
                      setMode(e.target.value as "driving" | "walking" | "cycling")
                    }
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-xs bg-white focus:outline-none"
                  >
                    <option value="driving">🚗 Driving</option>
                    <option value="walking">🚶 Walking</option>
                    <option value="cycling">🚲 Cycling</option>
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

              {directions?.route && (
                <div className="pt-3 border-t border-gray-100 space-y-3">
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
                    <p className="text-sm font-black text-gray-900">
                      {directions.route.distanceText} •{" "}
                      {directions.route.durationText}
                    </p>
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
          </div>
        </div>
      </main>
    </div>
  );
}