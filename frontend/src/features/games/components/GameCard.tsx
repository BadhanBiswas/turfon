
type GameCardProps = {
  id: string;
  hostName: string;
  hostImage?: string;
  joinedPlayers: number;
  maxPlayers: number;
  positionsNeeded: string;
  location: string;
  dateTime: string;
  level: string;
  price: number;
  onJoin: (gameId: string) => void;
};

export default function GameCard({
  id,
  hostName,
  hostImage,
  joinedPlayers,
  maxPlayers,
  positionsNeeded,
  location,
  dateTime,
  level,
  price,
  onJoin,
}: GameCardProps) {
  const progress =
    maxPlayers > 0
      ? Math.min((joinedPlayers / maxPlayers) * 100, 100)
      : 0;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md">

      {/* Host and player information */}
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-gray-200">
          <img
            src={hostImage || "/images/choshma_messi.jpg"}
            alt={hostName}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold text-black">
            {joinedPlayers}/{maxPlayers} Players
          </h3>

          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-[#55DC2E]"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="mt-2 text-right text-xs font-semibold text-[#45c923]">
            {positionsNeeded}
          </p>
        </div>
      </div>

      {/* Game details */}
      <div className="mt-5 flex-1 space-y-2 text-sm text-gray-800">
        <p className="font-semibold">Hosted by {hostName}</p>
        <p className="break-words">{location}</p>
        <p>{dateTime}</p>
        <p>{level}</p>
      </div>

      {/* Price and join button */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
        <p className="text-sm font-bold text-black">
          BDT {price}/- <span className="font-normal">per person</span>
        </p>

        <button
          onClick={() => onJoin(id)}
          disabled={joinedPlayers >= maxPlayers}
          className={`rounded-full px-6 py-2 text-sm font-semibold transition ${
            joinedPlayers >= maxPlayers
              ? "cursor-not-allowed bg-gray-300 text-gray-600"
              : "bg-[#202020] text-[#55DC2E] hover:bg-black"
          }`}
        >
          {joinedPlayers >= maxPlayers ? "FULL" : "JOIN"}
        </button>
      </div>
    </div>
  );
}
