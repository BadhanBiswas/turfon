import type { FastifyInstance } from "fastify";

export type TravelMode = "driving" | "walking" | "transit";

interface NominatimItem {
  lat: string;
  lon: string;
  display_name: string;
}

interface OsrmResponse {
  code: string;
  message?: string;
  routes?: Array<{
    distance: number;
    duration: number;
    legs?: Array<{
      summary?: string;
      distance: number;
      duration: number;
      steps?: Array<{
        distance: number;
        duration: number;
        name?: string;
        maneuver?: {
          type?: string;
          modifier?: string;
        };
      }>;
    }>;
  }>;
}

const USER_AGENT = "TurfonApp/1.0 (CSE471 Student Project)";

const parseCoords = (text: string): { lat: number; lng: number } | null => {
  const match = text
    .trim()
    .match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  return { lat: Number(match[1]), lng: Number(match[2]) };
};

const formatDistance = (meters: number) =>
  meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;

const formatDuration = (seconds: number) =>
  `${Math.max(1, Math.round(seconds / 60))} mins`;

const formatStepInstruction = (
  type?: string,
  modifier?: string,
  roadName?: string
) => {
  const road = roadName?.trim() ? ` onto ${roadName.trim()}` : "";
  const mod = modifier ? ` ${modifier.replace(/_/g, " ")}` : "";

  switch (type) {
    case "depart":
      return `Head${mod}${roadName?.trim() ? ` on ${roadName.trim()}` : ""}`;
    case "arrive":
      return "Arrive at the turf destination";
    case "roundabout":
    case "rotary":
      return `Take the roundabout${road}`;
    case "merge":
      return `Merge${mod}${road}`;
    default:
      return `Turn${mod}${road}`.trim();
  }
};

const geocodeAddressFree = async (
  query: string
): Promise<{ lat: number; lng: number; displayName: string } | null> => {
  const coords = parseCoords(query);
  if (coords) {
    return {
      lat: coords.lat,
      lng: coords.lng,
      displayName: `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
    };
  }

  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    query
  )}&format=json&limit=1`;

  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
  });

  if (!res.ok) return null;
  const results = (await res.json()) as NominatimItem[];
  if (!results || results.length === 0) return null;

  return {
    lat: Number(results[0].lat),
    lng: Number(results[0].lon),
    displayName: results[0].display_name,
  };
};

const buildExternalMapsUrl = (destination: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;

const buildDirectionsLink = (
  origin: string,
  destination: string,
  mode: TravelMode
) =>
  `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    origin
  )}&destination=${encodeURIComponent(destination)}&travelmode=${mode}`;

export const getTurfLocations = async (app: FastifyInstance, search?: string) => {
  const turfs = await app.prisma.turf.findMany({
    where: search?.trim()
      ? {
          OR: [
            { name: { contains: search.trim(), mode: "insensitive" } },
            { location: { contains: search.trim(), mode: "insensitive" } },
          ],
        }
      : undefined,
    select: {
      id: true,
      name: true,
      location: true,
      sport: true,
      pricePerHour: true,
      rating: true,
      latitude: true,
      longitude: true,
    },
    orderBy: { name: "asc" },
  });

  return turfs.map((turf) => {
    const destinationQuery =
      turf.latitude !== null && turf.longitude !== null
        ? `${turf.latitude},${turf.longitude}`
        : `${turf.name}, ${turf.location}, Dhaka, Bangladesh`;

    return {
      ...turf,
      googleMapsUrl: buildExternalMapsUrl(destinationQuery),
    };
  });
};

export const geocodeAndSaveTurf = async (
  app: FastifyInstance,
  turfId: string
) => {
  const turf = await app.prisma.turf.findUnique({ where: { id: turfId } });
  if (!turf) throw new Error("TURF_NOT_FOUND");

  const geo =
    (await geocodeAddressFree(`${turf.name}, ${turf.location}, Dhaka, Bangladesh`)) ||
    (await geocodeAddressFree(`${turf.location}, Dhaka, Bangladesh`));

  if (!geo) throw new Error("GEOCODE_NOT_FOUND");

  return app.prisma.turf.update({
    where: { id: turf.id },
    data: {
      latitude: geo.lat,
      longitude: geo.lng,
    },
  });
};

export const getDirectionsToTurf = async (
  app: FastifyInstance,
  input: {
    turfId: string;
    origin: string;
    mode: TravelMode;
  }
) => {
  const turf = await app.prisma.turf.findUnique({
    where: { id: input.turfId },
  });
  if (!turf) throw new Error("TURF_NOT_FOUND");

  // 1. Resolve destination coordinates (use cached coords or free Nominatim geocoding)
  let destLat = turf.latitude;
  let destLng = turf.longitude;
  let destLabel = `${turf.name}, ${turf.location}, Dhaka`;

  if (destLat === null || destLng === null) {
    const geoDest =
      (await geocodeAddressFree(`${turf.name}, ${turf.location}, Dhaka, Bangladesh`)) ||
      (await geocodeAddressFree(`${turf.location}, Dhaka, Bangladesh`));

    if (geoDest) {
      destLat = geoDest.lat;
      destLng = geoDest.lng;
      destLabel = geoDest.displayName;

      await app.prisma.turf.update({
        where: { id: turf.id },
        data: { latitude: destLat, longitude: destLng },
      });
    }
  }

  const destinationStr =
    destLat !== null && destLng !== null
      ? `${destLat},${destLng}`
      : `${turf.name}, ${turf.location}, Dhaka, Bangladesh`;

  const googleMapsDirectionsUrl = buildDirectionsLink(
    input.origin,
    destinationStr,
    input.mode
  );

  // 2. Resolve origin coordinates via free Nominatim (or GPS coordinates)
  const geoOrigin =
    (await geocodeAddressFree(input.origin)) ||
    (await geocodeAddressFree(`${input.origin}, Dhaka, Bangladesh`));

  if (!geoOrigin || destLat === null || destLng === null) {
    return {
      provider: "GOOGLE_MAPS_LINK_FALLBACK" as const,
      apiNotice:
        "Could not pinpoint one of the addresses automatically. Try a broader Dhaka area name (e.g. 'Merul Badda, Dhaka' or GPS), or open Google Maps directly.",
      turf,
      origin: input.origin,
      destination: destinationStr,
      mode: input.mode,
      googleMapsDirectionsUrl,
      route: null,
    };
  }

  // 3. Call free OSRM Routing API (note OSRM uses lng,lat order!)
  const osrmProfile = input.mode === "walking" ? "foot" : "driving";
  const osrmUrl = `https://router.project-osrm.org/route/v1/${osrmProfile}/${geoOrigin.lng},${geoOrigin.lat};${destLng},${destLat}?overview=false&steps=true`;

  const routeRes = await fetch(osrmUrl);
  const routeData = (await routeRes.json()) as OsrmResponse;

  if (routeData.code !== "Ok" || !routeData.routes?.[0]?.legs?.[0]) {
    return {
      provider: "GOOGLE_MAPS_LINK_FALLBACK" as const,
      apiNotice:
        "Free routing server could not calculate a road path right now. Use the Google Maps link below.",
      turf,
      origin: input.origin,
      destination: destinationStr,
      mode: input.mode,
      googleMapsDirectionsUrl,
      route: null,
    };
  }

  const route = routeData.routes[0];
  const leg = route.legs![0];

  return {
    provider: "OSRM_FREE_ROUTING" as const,
    apiNotice:
      input.mode === "transit"
        ? "Free routing shows road distance & ETA (for live Dhaka bus/metro transit times, click 'Open in Google Maps')."
        : null,
    turf,
    origin: input.origin,
    destination: destinationStr,
    mode: input.mode,
    googleMapsDirectionsUrl,
    route: {
      summary: leg.summary || "Fastest Route (OpenStreetMap / OSRM)",
      distanceText: formatDistance(route.distance),
      durationText: formatDuration(route.duration),
      startAddress: geoOrigin.displayName,
      endAddress: destLabel,
      startLocation: { lat: geoOrigin.lat, lng: geoOrigin.lng },
      endLocation: { lat: destLat, lng: destLng },
      steps: (leg.steps || []).map((step, index) => ({
        stepNumber: index + 1,
        instruction: formatStepInstruction(
          step.maneuver?.type,
          step.maneuver?.modifier,
          step.name
        ),
        distanceText: formatDistance(step.distance),
        durationText: formatDuration(step.duration),
      })),
    },
  };
};