import React, { Suspense } from "react";
import PaymentCheckout from "@/features/payments/PaymentCheckout";

export default function PaymentsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f4fbf7] flex items-center justify-center text-xs text-gray-500">
          Loading payment checkout...
        </div>
      }
    >
      <PaymentCheckout />
    </Suspense>
  );
}