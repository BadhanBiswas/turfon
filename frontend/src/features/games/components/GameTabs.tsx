
"use client";

type GameTabsProps = {
  activeTab: "join" | "players";
  onTabChange: (tab: "join" | "players") => void;
};

export default function GameTabs({
  activeTab,
  onTabChange,
}: GameTabsProps) {
  return (
    <div className="inline-flex rounded-full bg-gray-200 p-1.5">

      <button
        type="button"
        onClick={() => onTabChange("join")}
        className={`rounded-full px-7 py-3 text-[15px] font-semibold transition ${
          activeTab === "join"
            ? "bg-[#55DC2E] text-black"
            : "bg-transparent text-gray-500"
        }`}
      >
        Join a Game
      </button>

      <button
        type="button"
        onClick={() => onTabChange("players")}
        className={`rounded-full px-7 py-3 text-[15px] font-semibold transition ${
          activeTab === "players"
            ? "bg-[#55DC2E] text-black"
            : "bg-transparent text-gray-500"
        }`}
      >
        Look for Players
      </button>

    </div>
  );
}
