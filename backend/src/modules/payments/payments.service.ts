import crypto from "crypto";
import type { FastifyInstance } from "fastify";

const getSandboxSecret = () =>
  process.env.PAYMENT_SANDBOX_SECRET || "turfon-dev-sandbox-secret-change-me";

const createSignature = (transactionId: string, bookingId: string, amount: number) => {
  const payload = `${transactionId}:${bookingId}:${amount.toFixed(2)}`;
  return crypto
    .createHmac("sha256", getSandboxSecret())
    .update(payload)
    .digest("hex");
};

const verifySignature = (
  provided: string,
  transactionId: string,
  bookingId: string,
  amount: number
) => {
  const expected = createSignature(transactionId, bookingId, amount);
  const bufA = Buffer.from(provided, "utf8");
  const bufB = Buffer.from(expected, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

export interface InitiatePaymentInput {
  bookingId: string;
  method: "BKASH" | "NAGAD" | "CARD";
}

export interface VerifyPaymentInput {
  transactionId: string;
  outcome: "SUCCESS" | "FAILED" | "CANCELLED";
  signature: string;
}

export const initiatePayment = async (
  app: FastifyInstance,
  input: InitiatePaymentInput
) => {
  const booking = await app.prisma.booking.findUnique({
    where: { id: input.bookingId },
    include: {
      turf: { select: { id: true, name: true, location: true } },
    },
  });

  if (!booking) {
    throw new Error("BOOKING_NOT_FOUND");
  }

  if (booking.status === "CANCELLED") {
    throw new Error("BOOKING_CANCELLED");
  }

  // Prevent paying twice for the same booking
  const existingPaid = await app.prisma.payment.findFirst({
    where: { bookingId: booking.id, status: "PAID" },
  });

  if (existingPaid) {
    throw new Error("ALREADY_PAID");
  }

  // Server-authoritative amount (never trust frontend price)
  const amount = booking.totalPayable;
  const transactionId = `TXN-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const signature = createSignature(transactionId, booking.id, amount);

  const payment = await app.prisma.payment.create({
    data: {
      transactionId,
      bookingId: booking.id,
      provider: "TURFON_SANDBOX",
      method: input.method,
      amount,
      currency: "BDT",
      status: "PENDING",
      signature,
    },
    include: {
      booking: {
        include: {
          turf: { select: { name: true, location: true } },
        },
      },
    },
  });

  return payment;
};

export const verifyPayment = async (
  app: FastifyInstance,
  input: VerifyPaymentInput
) => {
  return app.prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { transactionId: input.transactionId },
      include: { booking: true },
    });

    if (!payment) {
      throw new Error("PAYMENT_NOT_FOUND");
    }

    if (payment.status === "PAID") {
      throw new Error("ALREADY_PAID");
    }

    const isValidSig = verifySignature(
      input.signature,
      payment.transactionId,
      payment.bookingId,
      payment.amount
    );

    if (!isValidSig) {
      throw new Error("INVALID_PAYMENT_SIGNATURE");
    }

    const nextStatus =
      input.outcome === "SUCCESS"
        ? "PAID"
        : input.outcome === "CANCELLED"
        ? "CANCELLED"
        : "FAILED";

    const gatewayRef =
      nextStatus === "PAID"
        ? `SBX-${crypto.randomBytes(4).toString("hex").toUpperCase()}`
        : null;

    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: nextStatus,
        gatewayRef,
        paidAt: nextStatus === "PAID" ? new Date() : null,
      },
      include: {
        booking: {
          include: {
            turf: { select: { id: true, name: true, location: true } },
          },
        },
      },
    });

    if (nextStatus === "PAID") {
      await tx.booking.update({
        where: { id: payment.bookingId },
        data: { status: "CONFIRMED" },
      });
    }

    return updatedPayment;
  });
};

export const listPayments = async (app: FastifyInstance, bookingId?: string) => {
  return app.prisma.payment.findMany({
    where: bookingId ? { bookingId } : undefined,
    include: {
      booking: {
        include: {
          turf: { select: { id: true, name: true, location: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
};

export const getPaymentById = async (app: FastifyInstance, id: string) => {
  return app.prisma.payment.findUnique({
    where: { id },
    include: {
      booking: {
        include: {
          turf: { select: { id: true, name: true, location: true } },
        },
      },
    },
  });
};