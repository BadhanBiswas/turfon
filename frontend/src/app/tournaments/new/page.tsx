"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiSend } from "@/lib/api";

const inputCls = "w-full rounded-md border px-3 py-2 text-sm";

export default function NewTournamentPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const f = new FormData(e.currentTarget);
    const iso = (k: string) => {
      const v = String(f.get(k) ?? "");
      return v ? new Date(v).toISOString() : "";
    };
    try {
      await apiSend("POST", "/api/v1/tournaments", {
        name: f.get("name"),
        description: f.get("description"),
        location: f.get("location"),
        venue: f.get("venue"),
        format: f.get("format"),
        startDate: iso("startDate"),
        registrationOpensAt: iso("registrationOpensAt"),
        registrationDeadline: iso("registrationDeadline"),
        maxTeams: Number(f.get("maxTeams")),
        entryFee: Number(f.get("entryFee") || 0),
      });
      router.push("/tournaments");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <h1 className="text-3xl font-bold tracking-tight">Organize a tournament</h1>

      

      <form onSubmit={onSubmit} className="space-y-4">
        <input name="name" required placeholder="Tournament name" className={inputCls} />
        <textarea name="description" placeholder="Description (optional)" className={inputCls} />
        <input name="location" required placeholder="Location (city / area)" className={inputCls} />
        <input name="venue" placeholder="Venue (optional)" className={inputCls} />
        <select name="format" required defaultValue="KNOCKOUT" className={inputCls}>
          <option value="KNOCKOUT">Knockout</option>
          <option value="GROUP_KNOCKOUT">Group + Knockout</option>
          <option value="ROUND_ROBIN">Round robin</option>
          <option value="LEAGUE">League</option>
        </select>
        <label className="block text-sm">Registration opens
          <input type="datetime-local" name="registrationOpensAt" required className={inputCls} />
        </label>
        <label className="block text-sm">Registration deadline
          <input type="datetime-local" name="registrationDeadline" required className={inputCls} />
        </label>
        <label className="block text-sm">Tournament start
          <input type="datetime-local" name="startDate" required className={inputCls} />
        </label>
        <div className="grid grid-cols-2 gap-4">
          <input name="maxTeams" type="number" min={2} required placeholder="Max teams" className={inputCls} />
          <input name="entryFee" type="number" min={0} step={1} placeholder="Entry fee (0 = free)" className={inputCls} />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={saving} className="rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50">
          {saving ? "Creating..." : "Create tournament"}
        </button>
      </form>
    </main>
  );
}