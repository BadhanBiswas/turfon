"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { authGet } from "@/lib/api";

export function ManageButton({
  tournamentId,
  organizerId,
}: {
  tournamentId: string;
  organizerId: string | null;
}) {
  const [isOrganizer, setIsOrganizer] = useState(false);

  useEffect(() => {
    if (!organizerId) return;
    authGet<{ user: { id: string } }>("/api/v1/auth/me")
      .then((r) => setIsOrganizer(r.user.id === organizerId))
      .catch(() => setIsOrganizer(false));
  }, [organizerId]);

  if (!isOrganizer) return null;

  return (
    <Link
      href={`/tournaments/${tournamentId}/manage`}
      className="block rounded-md bg-black px-4 py-2 text-center text-sm font-medium text-white"
    >
      Manage registrations
    </Link>
  );
}