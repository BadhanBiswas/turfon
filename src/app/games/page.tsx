
"use client";

import { useState } from "react";
import GameTabs from "@/features/games/components/GameTabs";
import GameCard from "@/features/games/components/GameCard";

export default function GamesPage() {
    const [activeTab, setActiveTab] = useState<"join" | "players">("join");
  const games = [
    {
      hostName: "Cristiano Ronaldo",
      
      joinedPlayers: 7,
      maxPlayers: 12,
      positionsNeeded: "2 Defenders needed",
      location: "Aftabnagar, Dhaka",
      dateTime: "Wednesday, Nov 10, 12:30-14:00",
      level: "Pro Level",
      price: 150,
    },
    {
      hostName: "Lionel Messi",
      joinedPlayers: 9,
      maxPlayers: 12,
      positionsNeeded: "1 Midfielder needed",
      location: "Bashundhara, Dhaka",
      dateTime: "Thursday, Nov 11, 16:00-17:30",
      level: "Intermediate",
      price: 200,
    },
    {
      hostName: "Neymar Jr.",
      joinedPlayers: 5,
      maxPlayers: 10,
      positionsNeeded: "2 Attackers needed",
      location: "Dhanmondi, Dhaka",
      dateTime: "Friday, Nov 12, 18:00-19:30",
      level: "Beginner",
      price: 120,
    },
      {
      hostName: "Neymar Jr.",
      joinedPlayers: 5,
      maxPlayers: 10,
      positionsNeeded: "2 Attackers needed",
      location: "Dhanmondi, Dhaka",
      dateTime: "Friday, Nov 12, 18:00-19:30",
      level: "Beginner",
      price: 120,
    },

  ];

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">

      <h1 className="mb-2 text-3xl font-bold">
        Join a Game
      </h1>

      <p className="mb-8 text-gray-500">
        Find a game and join other players.
      </p>

    <GameTabs
  activeTab={activeTab}
  onTabChange={setActiveTab}
/>

     {/* Tab content */}

{activeTab === "join" ? (

  <div className="mx-auto mt-8 flex max-w-[1020px] flex-col gap-8">
    {games.map((game, index) => (
      <GameCard
        key={index}
        {...game}
      />
    ))}
  </div>

) : (

  <div className="mt-8 text-center text-gray-500">
    Player listings will appear here.
  </div>

)}

    </main>
  );
}
