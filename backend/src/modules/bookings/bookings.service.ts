import type { FastifyInstance } from "fastify";
import { Prisma } from "@prisma/client";

const HOURLY_SLOTS = [
  { startTime: "06:00", endTime: "07:00", period: "morning", multiplier: 0.78 },
  { startTime: "07:00", endTime: "08:00", period: "morning", multiplier: 0.78 },
  { startTime: "08:00", endTime: "09:00", period: "morning", multiplier: 0.78 },
  { startTime: "09:00", endTime: "10:00", period: "morning", multiplier: 0.78 },
  { startTime: "10:00", endTime: "11:00", period: "morning", multiplier: 0.78 },
  { startTime: "14:00", endTime: "15:00", period: "afternoon", multiplier: 0.85 },
  { startTime: "15:00", endTime: "16:00", period: "afternoon", multiplier: 0.85 },
  { startTime: "16:00", endTime: "17:00", period: "afternoon", multiplier: 0.9 },
  { startTime: "17:00", endTime: "18:00", period: "evening", multiplier: 1.0 },
  { startTime: "18:00", endTime: "19:00", period: "evening", multiplier: 1.0 },
  { startTime: "19:00", endTime: "20:00", period: "evening", multiplier: 1.0 },
  { startTime: "20:00", endTime: "21:00", period: "evening", multiplier: 1.0 },
  { startTime: "21:00", endTime: "22:00", period: "evening", multiplier: 1.0 },
  { startTime: "22:00", endTime: "23:00", period: "evening", multiplier: 1.0 },
];

export interface CreateBookingInput {
  turfId: string;
  bookerName: string;
  contactPhone: string;
  date: string;
  startTime: string;
  endTime: string;
  matchType?: string;
}

export const getAvailability = async (
  app: FastifyInstance,
  turfId: string,
  date: string
) => {
  const turf = await app.prisma.turf.findUnique({ where: { id: turfId } });
  if (!turf) throw new Error("TURF_NOT_FOUND");

  const confirmedBookings = await app.prisma.booking.findMany({
    where: { turfId, date, status: "CONFIRMED" },
    select: {
      id: true,
      startTime: true,
      endTime: true,
      bookerName: true,
    },
  });

  const slots = HOURLY_SLOTS.map((slot) => {
    const conflict = confirmedBookings.find(
      (b) => b.startTime < slot.endTime && b.endTime > slot.startTime
    );
    const price = Math.round((turf.pricePerHour * slot.multiplier) / 50) * 50;

    return {
      startTime: slot.startTime,
      endTime: slot.endTime,
      period: slot.period,
      price,
      isBooked: Boolean(conflict),
      bookedBy: conflict ? conflict.bookerName : null,
      bookingCode: conflict ? `TRF-${conflict.id.slice(0, 6).toUpperCase()}` : null,
    };
  });

  return { turf, date, totalBookings: confirmedBookings.length, slots };
};

export const getAllBookings = async (
  app: FastifyInstance,
  turfId?: string,
  date?: string
) => {
  const where: Prisma.BookingWhereInput = {};
  if (turfId) where.turfId = turfId;
  if (date) where.date = date;

  return app.prisma.booking.findMany({
    where,
    include: {
      turf: { select: { id: true, name: true, location: true, sport: true } },
    },
    orderBy: { createdAt: "desc" },
  });
};

export const createBooking = async (
  app: FastifyInstance,
  input: CreateBookingInput
) => {
  if (input.startTime >= input.endTime) {
    throw new Error("INVALID_TIME_RANGE");
  }

  const platformFee = 50;

  const created = await app.prisma.$transaction(
    async (tx) => {
      const turf = await tx.turf.findUnique({ where: { id: input.turfId } });
      if (!turf) throw new Error("TURF_NOT_FOUND");

      // Overlap check: existing.startTime < new.endTime AND existing.endTime > new.startTime
      const overlapping = await tx.booking.findFirst({
        where: {
          turfId: input.turfId,
          date: input.date,
          status: "CONFIRMED",
          startTime: { lt: input.endTime },
          endTime: { gt: input.startTime },
        },
      });

      if (overlapping) throw new Error("SLOT_OVERLAP");

      const matchedSlot = HOURLY_SLOTS.find(
        (s) => s.startTime === input.startTime && s.endTime === input.endTime
      );
      const baseFee = matchedSlot
        ? Math.round((turf.pricePerHour * matchedSlot.multiplier) / 50) * 50
        : turf.pricePerHour;

      return tx.booking.create({
        data: {
          turfId: input.turfId,
          bookerName: input.bookerName.trim(),
          contactPhone: input.contactPhone.trim(),
          date: input.date,
          startTime: input.startTime,
          endTime: input.endTime,
          matchType: input.matchType?.trim() || "7v7 Friendly Scrimmage",
          totalPayable: baseFee + platformFee,
          status: "CONFIRMED",
        },
        include: {
          turf: { select: { name: true, location: true, fieldSize: true } },
        },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );

  return {
    ...created,
    bookingCode: `TRF-${created.id.slice(0, 6).toUpperCase()}`,
  };
};