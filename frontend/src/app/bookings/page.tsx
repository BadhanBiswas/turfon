import React, { Suspense } from "react";
import TurfAvailabilityBooking from "@/features/bookings/TurfAvailabilityBooking";

export default function BookingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f3faf6] flex items-center justify-center text-xs text-gray-500">
          Loading booking schedule...
        </div>
      }
    >
      <TurfAvailabilityBooking />
    </Suspense>
  );
}
