
import Link from "next/link";
import AuthNavbar from "@/components/auth/AuthNavbar";

export default function HomePage() {
    return (
        <main className="min-h-screen bg-[#f4fbf7] text-[#1a2e26]">
            <AuthNavbar />

            <section className="max-w-6xl mx-auto px-6 pt-24 pb-20 text-center">
                <p className="text-sm font-bold tracking-widest uppercase text-green-600">
                    Welcome to Turfon
                </p>

                <h1 className="mt-5 text-4xl md:text-6xl font-extrabold tracking-tight text-gray-950">
                    Find Your Game.
                    <br />
                    Book Your Turf.
                    <span className="text-green-600"> Play More.</span>
                </h1>

                <p className="mt-6 max-w-2xl mx-auto text-gray-600 text-base md:text-lg">
                    Discover sports turfs, connect with players, join games,
                    and participate in tournaments — all in one place.
                </p>

                <div className="mt-10 flex flex-wrap justify-center gap-4">
                    <Link href="/turfs" className="rounded-full bg-green-600 px-8 py-3.5 text-white font-semibold hover:bg-green-700 transition">
                        Find Turfs
                    </Link>

                    <Link href="/games" className="rounded-full border border-gray-300 bg-white px-8 py-3.5 text-gray-800 font-semibold hover:border-green-500 transition">
                        Explore Games
                    </Link>
                </div>

                <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                    <Link href="/turfs" className="rounded-2xl bg-white border border-green-100 p-7 shadow-sm hover:shadow-md transition">
                        <h2 className="text-xl font-bold">Find Turfs</h2>
                        <p className="mt-3 text-sm text-gray-500">
                            Explore sports facilities and find a place to play.
                        </p>
                    </Link>

                    <Link href="/games" className="rounded-2xl bg-white border border-green-100 p-7 shadow-sm hover:shadow-md transition">
                        <h2 className="text-xl font-bold">Join Games</h2>
                        <p className="mt-3 text-sm text-gray-500">
                            Find players and organize your next match.
                        </p>
                    </Link>

                    <Link href="/tournaments" className="rounded-2xl bg-white border border-green-100 p-7 shadow-sm hover:shadow-md transition">
                        <h2 className="text-xl font-bold">Tournaments</h2>
                        <p className="mt-3 text-sm text-gray-500">
                            Discover competitions and register your team.
                        </p>
                    </Link>
                </div>
            </section>
        </main>
    );
}
