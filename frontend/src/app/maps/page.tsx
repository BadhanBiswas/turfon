import React, { Suspense } from "react";
import TurfMapsDirections from "@/features/maps/TurfMapsDirections";

export default function MapsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f4fbf7] flex items-center justify-center text-xs text-gray-500">
          Loading turf map &amp; directions...
        </div>
      }
    >
      <TurfMapsDirections />
    </Suspense>
  );
}