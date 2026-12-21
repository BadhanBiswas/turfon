import type { FastifyInstance } from "fastify";
import type { Prisma } from "@prisma/client";

export interface TurfFilters {
  location?: string;
  sport?: string;
  surface?: string;
  fieldSize?: string;
  maxPrice?: number;
  floodlights?: boolean;
  locker?: boolean;
  parking?: boolean;
  sort?: string;
}

export interface CreateTurfInput {
  name: string;
  location: string;
  sport: string;
  surface?: string;
  pricePerHour: number;
  fieldSize?: string;
  hasFloodlights?: boolean;
  hasLocker?: boolean;
  hasParking?: boolean;
  imageUrl?: string;
  images?: string[];
}

export const getAllTurfs = async (
  app: FastifyInstance,
  filters: TurfFilters
) => {
  const where: Prisma.TurfWhereInput = {};

  if (filters.location?.trim()) {
    where.OR = [
      { location: { contains: filters.location.trim(), mode: "insensitive" } },
      { name: { contains: filters.location.trim(), mode: "insensitive" } },
    ];
  }
  if (filters.sport && filters.sport !== "All Turfs") {
    where.sport = { contains: filters.sport.trim(), mode: "insensitive" };
  }
  if (filters.surface && filters.surface !== "All Surfaces") {
    where.surface = { contains: filters.surface.trim(), mode: "insensitive" };
  }
  if (filters.fieldSize && filters.fieldSize !== "All Sizes") {
    where.fieldSize = { contains: filters.fieldSize.trim(), mode: "insensitive" };
  }
  if (filters.maxPrice !== undefined && !Number.isNaN(filters.maxPrice)) {
    where.pricePerHour = { lte: filters.maxPrice };
  }
  if (filters.floodlights) where.hasFloodlights = true;
  if (filters.locker) where.hasLocker = true;
  if (filters.parking) where.hasParking = true;

  let orderBy: Prisma.TurfOrderByWithRelationInput = { createdAt: "desc" };
  if (filters.sort === "price_asc") orderBy = { pricePerHour: "asc" };
  else if (filters.sort === "price_desc") orderBy = { pricePerHour: "desc" };
  else if (filters.sort === "rating") orderBy = { rating: "desc" };

  return app.prisma.turf.findMany({ where, orderBy });
};

export const getTurfById = async (app: FastifyInstance, id: string) => {
  return app.prisma.turf.findUnique({ where: { id } });
};

export const createTurf = async (
  app: FastifyInstance,
  data: CreateTurfInput
) => {
  const cleanImages = Array.isArray(data.images)
    ? data.images.filter((img) => typeof img === "string" && img.trim().length > 0)
    : [];

  const coverImage =
    data.imageUrl?.trim() || (cleanImages.length > 0 ? cleanImages[0] : null);

  return app.prisma.turf.create({
    data: {
      name: data.name.trim(),
      location: data.location.trim(),
      sport: data.sport.trim(),
      surface: data.surface?.trim() || "FIFA Pro Synthetic 50mm",
      pricePerHour: data.pricePerHour,
      fieldSize: data.fieldSize?.trim() || "7-a-side",
      rating: 4.8,
      reviewCount: 1,
      hasFloodlights: Boolean(data.hasFloodlights),
      hasLocker: Boolean(data.hasLocker),
      hasParking: Boolean(data.hasParking),
      imageUrl: coverImage,
      images: cleanImages.length > 0 ? cleanImages : coverImage ? [coverImage] : [],
    },
  });
};