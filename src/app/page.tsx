export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">Turfon</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Project foundation is ready.</h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
        Next.js, TypeScript, Tailwind CSS, and a PostgreSQL-backed Prisma data layer are configured.
      </p>
    </main>
  );
}
