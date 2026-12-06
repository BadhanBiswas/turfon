import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

// 1. GET: Search & filter real turf records
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const location = searchParams.get("location");
    const sport = searchParams.get("sport");
    const maxPrice = searchParams.get("maxPrice");
    const floodlights = searchParams.get("floodlights");
    const locker = searchParams.get("locker");
    const parking = searchParams.get("parking");

    const where: any = {};

    if (location && location.trim() !== "") {
      where.location = { contains: location, mode: "insensitive" };
    }
    if (sport && sport !== "All Turfs") {
      where.sport = { contains: sport, mode: "insensitive" };
    }
    if (maxPrice) {
      where.pricePerHour = { lte: parseFloat(maxPrice) };
    }
    if (floodlights === "true") where.hasFloodlights = true;
    if (locker === "true") where.hasLocker = true;
    if (parking === "true") where.hasParking = true;

    const turfs = await prisma.turf.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(turfs, { status: 200 });
  } catch (error) {
    console.error("Error fetching turfs:", error);
    return NextResponse.json({ error: "Failed to fetch turfs" }, { status: 500 });
  }
}

// 2. POST: Create a real turf record
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      name,
      location,
      sport,
      pricePerHour,
      surface,
      fieldSize,
      hasFloodlights,
      hasLocker,
      hasParking,
      imageUrl,
    } = body;

    if (!name || !location || !sport || !pricePerHour) {
      return NextResponse.json(
        { error: "Name, location, sport, and price per hour are required." },
        { status: 400 }
      );
    }

    const newTurf = await prisma.turf.create({
      data: {
        name,
        location,
        sport,
        surface: surface || "Synthetic Turf",
        pricePerHour: parseFloat(pricePerHour),
        fieldSize: fieldSize || "7v7",
        rating: 4.8,
        reviewCount: 1,
        hasFloodlights: Boolean(hasFloodlights),
        hasLocker: Boolean(hasLocker),
        hasParking: Boolean(hasParking),
        imageUrl: imageUrl || "/images/turf-placeholder.jpg",
      },
    });

    return NextResponse.json(newTurf, { status: 201 });
  } catch (error) {
    console.error("Error creating turf:", error);
    return NextResponse.json({ error: "Could not create turf record" }, { status: 500 });
  }
}