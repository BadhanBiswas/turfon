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

 const progress = maxPlayers > 0
  ? Math.min((joinedPlayers / maxPlayers) * 100, 100)
  : 0;

  return (

  <div className="w-full rounded-[27px] bg-white p-7 sm:p-9">

    {/* Upper section */}
    <div className="flex items-start gap-6">

      {/* Host profile picture */}
     
{/* Host profile picture */}
<div className="h-24 w-24 shrink-0 overflow-hidden rounded-full bg-gray-300">
  <img
    src={hostImage || "/images/choshma_messi.jpg"}
    alt={hostName}
    className="h-full w-full object-cover"
  />
</div>


      {/* Player information */}
      <div className="flex-1 pt-1">

        <h3 className="text-[17px] font-bold text-black">
          {joinedPlayers}/{maxPlayers} Players
        </h3>

        {/* Progress bar */}
        <div className="mt-3 h-[13px] w-full overflow-hidden rounded-full bg-[#D9D9D9]">
          <div
            className="h-full rounded-full bg-[#55DC2E]"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Positions needed */}
        <p className="mt-3 text-right text-[17px] font-medium text-[#55DC2E]">
          {positionsNeeded}
        </p>

      </div>
    </div>

    {/* Lower section */}
    <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">

      {/* Game details */}
      <div className="space-y-3 text-[17px] font-semibold text-black">
        <p>Hosted by {hostName}</p>
        <p>{location}</p>
        <p>{dateTime}</p>
        <p>{level}</p>
      </div>

      {/* Price and Join button */}
      <div className="flex flex-wrap items-center gap-5 sm:justify-end">

        <p className="text-[17px] font-semibold text-black">
          BDT {price}/- per Person
        </p>

     
<button
  onClick={() => onJoin(id)}
  disabled={joinedPlayers >= maxPlayers}
  className={`h-[41px] w-[188px] rounded-full text-[17px] font-semibold transition ${
    joinedPlayers >= maxPlayers
      ? "cursor-not-allowed bg-gray-300 text-gray-600"
      : "bg-[#202020] text-[#55DC2E] hover:bg-black"
  }`}
>
  {joinedPlayers >= maxPlayers ? "FULL" : "JOIN"}
</button>


      </div>
    </div>

  </div>
);



}
