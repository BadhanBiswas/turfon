
type PlayerCardProps = {
    id: string;
    name: string;
    image: string | null;
    ageRange: string;
    preferredSport: string;
    positions: string[];
    skillLevel: string;
    isAvailable: boolean;
    onInvite: (playerId: string) => void;
};

export default function PlayerCard({
    id,
    name,
    image,
    ageRange,
    preferredSport,
    positions,
    skillLevel,
    isAvailable,
    onInvite,
}: PlayerCardProps) {
    return (
        <div className="flex h-full flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md">

            {/* Player information */}
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-4">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-gray-200 flex items-center justify-center">
                        {image ? (
                            <img
                                src={image}
                                alt={name}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <span className="text-2xl font-bold text-gray-500">
                                {name.charAt(0).toUpperCase()}
                            </span>
                        )}
                    </div>

                    <div className="min-w-0">
                        <h3 className="truncate text-base font-bold text-black">
                            {name}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                            {preferredSport}
                        </p>
                    </div>
                </div>

                {/* Availability indicator */}
                <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        isAvailable ? "bg-green-500" : "bg-red-500"
                    }`}
                    title={isAvailable ? "Available" : "Unavailable"}
                />
            </div>

            {/* Player details */}
            <div className="mt-5 flex-1 space-y-3 text-sm text-gray-800">
                <div>
                    <p className="text-xs font-medium text-gray-400">
                        AGE RANGE
                    </p>
                    <p className="mt-1 font-semibold">{ageRange}</p>
                </div>

                <div>
                    <p className="text-xs font-medium text-gray-400">
                        PLAYING POSITIONS
                    </p>
                    <p className="mt-1 font-semibold">
                        {positions.join(", ")}
                    </p>
                </div>

                <div>
                    <p className="text-xs font-medium text-gray-400">
                        SKILL LEVEL
                    </p>
                    <p className="mt-1 font-semibold">{skillLevel}</p>
                </div>
            </div>

            {/* Availability and invite button */}
            <div className="mt-5 border-t border-gray-100 pt-4">
                <div className="mb-4 flex items-center justify-between">
                    <p className="text-sm font-semibold text-gray-700">
                        Availability
                    </p>

                    <span
                        className={`text-sm font-semibold ${
                            isAvailable ? "text-green-600" : "text-red-500"
                        }`}
                    >
                        {isAvailable ? "Available" : "Unavailable"}
                    </span>
                </div>

                <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => onInvite(id)}
                    className={`w-full rounded-full py-2.5 text-sm font-semibold transition ${
                        isAvailable
                            ? "bg-[#202020] text-[#55DC2E] hover:bg-black"
                            : "cursor-not-allowed bg-gray-200 text-gray-500"
                    }`}
                >
                    {isAvailable ? "INVITE" : "UNAVAILABLE"}
                </button>
            </div>
        </div>
    );
}
