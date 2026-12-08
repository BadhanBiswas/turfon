
"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import GameTabs from "@/features/games/components/GameTabs";
import GameCard from "@/features/games/components/GameCard";

type Game = {
  id: string;
  hostName: string | null;
  hostImage: string | null;
  joinedPlayers: number;
  maxPlayers: number;
  positionsNeeded: string;
  location: string;
  dateTime: string;
  endsAt: string;
  level: string;
  price: number;
};

type DemoUser = {
  id: string;
  name: string;
  email: string;
};

export default function GamesPage() {

  const [activeTab, setActiveTab] = useState<"join" | "players">("join");
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [demoUsers, setDemoUsers] = useState<DemoUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");

  useEffect(() => {
    async function fetchGames() {
      try {
        const response = await fetch("http://localhost:5000/games");

        if (!response.ok) {
          throw new Error("Failed to load games");
        }

        const data = await response.json();
        setGames(data);
      } catch (error) {
        console.error(error);
        setError("Could not load games. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    fetchGames();
  }, []);

useEffect(() => {
  async function fetchDemoUsers() {
    try {
      const response = await fetch("http://localhost:5000/demo-users");

      if (!response.ok) {
        throw new Error("Failed to load demo users");
      }

      const data = await response.json();

      setDemoUsers(data);

      if (data.length > 0) {
        setSelectedUserId(data[0].id);
      }
    } catch (error) {
      console.error(error);
    }
  }

  fetchDemoUsers();
}, []);

  async function handleJoin(gameId: string) {
    if (!selectedUserId) {
  alert("Please select a demo player first.");
  return;
}
  try {
    const response = await fetch("http://localhost:5000/games/join", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
  gameId,
  userId: selectedUserId,
}),
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.error);
      return;
    }

    setGames((currentGames) =>
      currentGames.map((game) =>
        game.id === gameId
          ? {
              ...game,
              joinedPlayers: data.joinedPlayers,
              price: data.price,
            }
          : game
      )
    );

    alert(data.message);

  } catch (error) {
    console.error(error);
    alert("Could not join the game. Please try again.");
  }
}

  function formatDateTime(start: string, end: string) {
    const startDate = new Date(start);
    const endDate = new Date(end);

    const date = new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      timeZone: "Asia/Dhaka",
    }).format(startDate);

    const timeOptions: Intl.DateTimeFormatOptions = {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Dhaka",
    };

    const startTime = new Intl.DateTimeFormat("en-GB", timeOptions).format(startDate);
    const endTime = new Intl.DateTimeFormat("en-GB", timeOptions).format(endDate);

    return `${date}, ${startTime}-${endTime}`;
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">

      <h1 className="mb-2 text-3xl font-bold">
        Join a Game
      </h1>

      <p className="mb-8 text-gray-500">
        Find a game and join other players.
      </p>
<div className="mb-6 flex items-center gap-3">
  <label htmlFor="demo-player" className="font-medium">
    Demo player:
  </label>

  <select
    id="demo-player"
    value={selectedUserId}
    onChange={(e) => setSelectedUserId(e.target.value)}
    className="rounded-lg border border-gray-300 px-4 py-2"
  >
    {demoUsers.map((user) => (
      <option key={user.id} value={user.id}>
        {user.name}
      </option>
    ))}
  </select>
  </div>
<div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

  <GameTabs
    activeTab={activeTab}
    onTabChange={setActiveTab}
  />

  <Link
    href="/games/create"
    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#55DC2E] px-6 py-3 font-semibold text-black transition hover:bg-[#45c923]"
  >
    <span className="text-xl">+</span>
    Create Game
  </Link>

</div>

      {/* Tab content */}

      {activeTab === "join" ? (

        <div className="mx-auto mt-8 flex max-w-[1020px] flex-col gap-8">

          {loading ? (
            <p className="text-center text-gray-500">
              Loading games...
            </p>
          ) : error ? (
            <p className="text-center text-red-500">
              {error}
            </p>
          ) : games.length === 0 ? (
            <p className="text-center text-gray-500">
              No games available right now.
            </p>
          ) : (

            games.map((game) => (
              <GameCard
                key={game.id}
                {...game}
                
                onJoin={handleJoin}
                hostName={game.hostName ?? "Unknown host"}
                hostImage={game.hostImage ?? undefined}
                dateTime={formatDateTime(game.dateTime, game.endsAt)}
              />
            ))

          )}

        </div>

      ) : (

        <div className="mt-8 text-center text-gray-500">
          Player listings UNDER CONSTRUCTION.
        </div>

      )}

    </main>
  );
}
