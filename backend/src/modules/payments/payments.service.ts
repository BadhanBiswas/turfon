import crypto from "crypto";
import type { FastifyInstance } from "fastify";
import { PaymentMethod, PaymentStatus } from "@prisma/client";

const getSslczConfig = () => {
  const storeId = process.env.SSLCZ_STORE_ID?.trim();
  const storePasswd = process.env.SSLCZ_STORE_PASSWORD?.trim();
  const isLive = process.env.SSLCZ_IS_LIVE === "true";
  const backendUrl = (process.env.BACKEND_URL || "http://localhost:5000").replace(/\/$/, "");
  const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");

  const baseUrl = isLive
    ? "https://securepay.sslcommerz.com"
    : "https://sandbox.sslcommerz.com";

  return { storeId, storePasswd, baseUrl, backendUrl, frontendUrl };
};

interface SslczInitResponse {
  status: string;
  failedreason?: string;
  sessionkey?: string;
  GatewayPageURL?: string;
}

interface SslczValidationResponse {
  status: string;
  tran_id?: string;
  val_id?: string;
  amount?: string;
  currency?: string;
  bank_tran_id?: string;
  card_type?: string;
}

export interface InitiateSslczInput {
  bookingId: string;
  method?: PaymentMethod;
  userId?: string;
}

export interface SslczCallbackPayload {
  tran_id?: string;
  val_id?: string;
  status?: string;
  amount?: string;
  bank_tran_id?: string;
  card_type?: string;
}

export const initiateSslczPayment = async (
  app: FastifyInstance,
  input: InitiateSslczInput
) => {
  const { storeId, storePasswd, baseUrl, backendUrl } = getSslczConfig();

  if (!storeId || !storePasswd) {
    throw new Error("SSLCZ_CREDENTIALS_MISSING");
  }

  const booking = await app.prisma.booking.findUnique({
    where: { id: input.bookingId },
    include: {
      turf: { select: { id: true, name: true, location: true } },
    },
  });

  if (!booking) throw new Error("BOOKING_NOT_FOUND");
  if (booking.status === "CANCELLED") throw new Error("BOOKING_CANCELLED");

  const existingPaid = await app.prisma.payment.findFirst({
    where: { bookingId: booking.id, status: PaymentStatus.PAID },
  });
  if (existingPaid) throw new Error("ALREADY_PAID");

  // Authoritative amount from PostgreSQL (Section 14: never trust frontend price)
  const amount = booking.totalPayable;
  const transactionId = `TXN-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  // 1. Create PENDING payment record in PostgreSQL
  const payment = await app.prisma.payment.create({
    data: {
      transactionId,
      bookingId: booking.id,
      userId: input.userId ?? null,
      provider: "SSLCOMMERZ_SANDBOX",
      method: input.method || PaymentMethod.CARD,
      amount,
      currency: "BDT",
      status: PaymentStatus.PENDING,
      signature: "PENDING_SESSION",
    },
  });

  // 2. Call SSLCommerz v4 Session API (application/x-www-form-urlencoded)
  const formBody = new URLSearchParams({
    store_id: storeId,
    store_passwd: storePasswd,
    total_amount: amount.toFixed(2),
    currency: "BDT",
    tran_id: transactionId,
    success_url: `${backendUrl}/api/v1/payments/sslcommerz/success`,
    fail_url: `${backendUrl}/api/v1/payments/sslcommerz/fail`,
    cancel_url: `${backendUrl}/api/v1/payments/sslcommerz/cancel`,
    ipn_url: `${backendUrl}/api/v1/payments/sslcommerz/ipn`,
    shipping_method: "NO",
    product_name: `Turf Booking - ${booking.turf.name}`,
    product_category: "Sports Facility",
    product_profile: "non-physical-goods",
    cus_name: booking.bookerName,
    cus_email: "player@turfon.local",
    cus_add1: booking.turf.location || "Dhaka",
    cus_city: "Dhaka",
    cus_country: "Bangladesh",
    cus_phone: booking.contactPhone,
  });

  const sslRes = await fetch(`${baseUrl}/gwprocess/v4/api.php`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formBody.toString(),
  });

  const sslData = (await sslRes.json()) as SslczInitResponse;

  if (sslData.status !== "SUCCESS" || !sslData.GatewayPageURL) {
    await app.prisma.payment.update({
      where: { id: payment.id },
      data: { status: PaymentStatus.FAILED },
    });
    throw new Error(sslData.failedreason || "SSLCZ_INIT_FAILED");
  }

  // Save SSLCommerz sessionkey
  const updatedPayment = await app.prisma.payment.update({
    where: { id: payment.id },
    data: { signature: sslData.sessionkey || "SSLCZ_SESSION" },
  });

  return {
    payment: updatedPayment,
    gatewayUrl: sslData.GatewayPageURL,
  };
};

export const handleSslczSuccess = async (
  app: FastifyInstance,
  payload: SslczCallbackPayload
) => {
  const { storeId, storePasswd, baseUrl, frontendUrl } = getSslczConfig();
  const tranId = payload.tran_id;
  const valId = payload.val_id;

  if (!tranId || !valId || !storeId || !storePasswd) {
    return `${frontendUrl}/payments?status=failed&reason=missing_params`;
  }

  const payment = await app.prisma.payment.findUnique({
    where: { transactionId: tranId },
  });

  if (!payment) {
    return `${frontendUrl}/payments?status=failed&reason=payment_not_found`;
  }

  if (payment.status === PaymentStatus.PAID) {
    return `${frontendUrl}/payments?bookingId=${payment.bookingId}&status=success&tranId=${tranId}`;
  }

  // Official SSLCommerz Order Validation API
  const validateUrl = `${baseUrl}/validator/api/validationserverAPI.php?val_id=${encodeURIComponent(
    valId
  )}&store_id=${encodeURIComponent(storeId)}&store_passwd=${encodeURIComponent(
    storePasswd
  )}&format=json`;

  const valRes = await fetch(validateUrl);
  const valData = (await valRes.json()) as SslczValidationResponse;

  const isValidStatus =
    valData.status === "VALID" || valData.status === "VALIDATED";
  const amountMatches =
    Math.abs(Number(valData.amount || 0) - payment.amount) < 0.01;
  const tranMatches = valData.tran_id === payment.transactionId;

  if (!isValidStatus || !amountMatches || !tranMatches) {
    await app.prisma.payment.update({
      where: { id: payment.id },
      data: { status: PaymentStatus.FAILED },
    });
    return `${frontendUrl}/payments?bookingId=${payment.bookingId}&status=failed&tranId=${tranId}`;
  }

  // Atomically update Payment + Booking in PostgreSQL
  await app.prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.PAID,
        gatewayRef: valData.bank_tran_id || valId,
        paidAt: new Date(),
      },
    });

    await tx.booking.update({
      where: { id: payment.bookingId },
      data: { status: "CONFIRMED" },
    });
  });

  return `${frontendUrl}/payments?bookingId=${payment.bookingId}&status=success&tranId=${tranId}`;
};

export const handleSslczFailOrCancel = async (
  app: FastifyInstance,
  tranId: string | undefined,
  nextStatus: "FAILED" | "CANCELLED"
) => {
  const { frontendUrl } = getSslczConfig();

  if (!tranId) {
    return `${frontendUrl}/payments?status=${nextStatus.toLowerCase()}`;
  }

  const payment = await app.prisma.payment.findUnique({
    where: { transactionId: tranId },
  });

  if (!payment) {
    return `${frontendUrl}/payments?status=${nextStatus.toLowerCase()}`;
  }

  // Do not overwrite an already PAID record
  if (payment.status === PaymentStatus.PENDING) {
    await app.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status:
          nextStatus === "CANCELLED"
            ? PaymentStatus.CANCELLED
            : PaymentStatus.FAILED,
      },
    });
  }

  return `${frontendUrl}/payments?bookingId=${payment.bookingId}&status=${nextStatus.toLowerCase()}&tranId=${tranId}`;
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