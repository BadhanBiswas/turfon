
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

interface Turf {
  id: string;
  name: string;
  location: string;
  sport: string;
  pricePerHour: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function CreateGamePage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [gameMode, setGameMode] = useState<"matchmaking" | "challenge">(
    "matchmaking"
  );

  const [sport, setSport] = useState("");
  const [gameFormat, setGameFormat] = useState("");
  const [turf, setTurf] = useState("");
  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [turfLoading, setTurfLoading] = useState(true);
  const [turfError, setTurfError] = useState("");

  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [skillLevel, setSkillLevel] = useState("");
  const [positionsNeeded, setPositionsNeeded] = useState("Any position");
  const [maxPlayers, setMaxPlayers] = useState("12");
  const [totalPrice, setTotalPrice] = useState("600");
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Require login
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  // Fetch registered turfs
  useEffect(() => {
    const fetchTurfs = async () => {
      try {
        const response = await fetch(`${API_URL}/api/v1/turfs`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error("Failed to load registered turfs.");
        }

        setTurfs(result.data);
      } catch (err) {
        setTurfError(
          err instanceof Error ? err.message : "Could not load turfs."
        );
      } finally {
        setTurfLoading(false);
      }
    };

    fetchTurfs();
  }, []);

  // Get today's date using local time
  const today = new Date();
  const minDate =
    `${today.getFullYear()}-` +
    `${String(today.getMonth() + 1).padStart(2, "0")}-` +
    `${String(today.getDate()).padStart(2, "0")}`;

  const players = Number(maxPlayers);
  const price = Number(totalPrice);

  const validPlayers = Number.isInteger(players) && players > 0;
  const validPrice = Number.isInteger(price) && price >= 0;

  const perPersonPrice =
    validPlayers && validPrice ? Math.ceil(price / players) : 0;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!user) {
      router.push("/login");
      return;
    }

    if (
      !sport ||
      !gameFormat ||
      !turf ||
      !date ||
      !startTime ||
      !endTime ||
      !skillLevel
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (date < minDate) {
      setError("Please choose today or a future date.");
      return;
    }

    if (endTime <= startTime) {
      setError("End time must be later than start time.");
      return;
    }

    if (!validPlayers) {
      setError("Maximum players must be a positive whole number.");
      return;
    }

    if (!validPrice) {
      setError("Total price must be a non-negative whole number.");
      return;
    }

    const selectedTurf = turfs.find((item) => item.id === turf);

    if (!selectedTurf) {
      setError("Please choose a valid registered turf.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/games`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          turfId: selectedTurf.id,
          sport: sport,
          location: `${selectedTurf.name}, ${selectedTurf.location}`,
          startsAt: new Date(`${date}T${startTime}:00`).toISOString(),
          endsAt: new Date(`${date}T${endTime}:00`).toISOString(),
          skillLevel,
          maxPlayers: players,
          positionsNeeded: `${gameFormat} - ${positionsNeeded}`,
          totalPrice: price,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not create the game.");
      }

      setMessage("Game created successfully.");
      router.push("/games");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create the game."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || !user) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Checking login...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f6f4] px-5 py-12">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-2 text-3xl font-bold text-gray-900">
          Create Game
        </h1>

        <p className="mb-8 text-gray-500">
          Set up a game and invite other players to join.
        </p>

        <p className="mb-5 text-sm text-gray-500">
          Game host: <span className="font-semibold text-gray-900">{user.name}</span>
        </p>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white p-6 shadow-sm sm:p-10"
        >
          {/* Game mode */}
          <div className="mb-8 flex rounded-full bg-gray-100 p-1.5">
            <button
              type="button"
              onClick={() => setGameMode("matchmaking")}
              className={`flex-1 rounded-full px-4 py-3 text-sm font-semibold transition ${
                gameMode === "matchmaking"
                  ? "bg-[#55DC2E] text-black"
                  : "text-gray-500"
              }`}
            >
              Match Making
            </button>

            <button
              type="button"
              onClick={() => setGameMode("challenge")}
              className={`flex-1 rounded-full px-4 py-3 text-sm font-semibold transition ${
                gameMode === "challenge"
                  ? "bg-[#55DC2E] text-black"
                  : "text-gray-500"
              }`}
            >
              Challenge a Team
            </button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {/* Sport */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Select Sport *
              </label>
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3"
              >
                <option value="">Choose sport</option>
                <option value="Football">Football</option>
                <option value="Futsal">Futsal</option>
              </select>
            </div>

            {/* Game format */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Game Format *
              </label>
              <select
                value={gameFormat}
                onChange={(e) => setGameFormat(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3"
              >
                <option value="">Choose format</option>
                <option value="5-a-side">5-a-side</option>
                <option value="7-a-side">7-a-side</option>
                <option value="11-a-side">11-a-side</option>
              </select>
            </div>

            {/* Registered turf */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Choose Registered Turf *
              </label>

              <select
                value={turf}
                onChange={(e) => setTurf(e.target.value)}
                disabled={turfLoading || turfs.length === 0}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 disabled:cursor-not-allowed disabled:bg-gray-100"
              >
                <option value="">
                  {turfLoading
                    ? "Loading registered turfs..."
                    : turfs.length === 0
                      ? "No registered turfs available"
                      : "Choose a turf"}
                </option>

                {turfs.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {item.location} ({item.sport})
                  </option>
                ))}
              </select>

              {turfError && (
                <p className="mt-1 text-xs text-red-500">{turfError}</p>
              )}

              {!turfLoading && !turfError && turfs.length > 0 && (
                <p className="mt-1 text-xs text-gray-400">
                  {turfs.length} registered turf(s) available.
                </p>
              )}
            </div>

            {/* Date */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Date *
              </label>
              <input
                type="date"
                min={minDate}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3"
              />
            </div>

            {/* Start time */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Start Time *
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3"
              />
            </div>

            {/* End time */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                End Time *
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3"
              />
            </div>

            {/* Visibility */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Game Visibility
              </label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3"
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>

            {/* Skill level */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Professionalism Level *
              </label>
              <select
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3"
              >
                <option value="">Select level</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            {/* Position */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Position Needed
              </label>
              <select
                value={positionsNeeded}
                onChange={(e) => setPositionsNeeded(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3"
              >
                <option value="Any position">Any position</option>
                <option value="Goalkeeper">Goalkeeper</option>
                <option value="Defender">Defender</option>
                <option value="Midfielder">Midfielder</option>
                <option value="Forward">Forward</option>
              </select>
            </div>

            {/* Maximum players */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Maximum Players *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3"
              />
            </div>

            {/* Total price */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Total Game Price (BDT) *
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={totalPrice}
                onChange={(e) => setTotalPrice(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3"
              />
            </div>
          </div>

          {/* Price preview */}
          <div className="mt-8 rounded-2xl bg-[#f5f6f4] p-5 text-center">
            <p className="text-sm text-gray-500">
              Estimated price per person
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              BDT {perPersonPrice}/-
            </p>
          </div>

          {/* Feedback */}
          {error && (
            <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          {message && (
            <p className="mt-5 rounded-xl bg-green-50 p-3 text-sm text-green-700">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 w-full rounded-xl bg-[#202020] px-6 py-4 font-semibold text-[#55DC2E] transition hover:bg-black disabled:opacity-50"
          >
            {submitting ? "Creating Game..." : "Create Game"}
          </button>
        </form>
      </div>
    </main>
  );
}
