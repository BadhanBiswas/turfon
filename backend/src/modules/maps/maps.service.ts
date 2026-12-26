import type { FastifyInstance } from "fastify";

export type TravelMode = "driving" | "walking" | "cycling";

interface MapboxGeocodeResponse {
  features?: Array<{
    place_name: string;
    center: [number, number]; // [longitude, latitude]
  }>;
}

interface MapboxDirectionsResponse {
  code: string;
  message?: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry: {
      type: "LineString";
      coordinates: Array<[number, number]>;
    };
    legs?: Array<{
      summary?: string;
      distance: number;
      duration: number;
      steps?: Array<{
        distance: number;
        duration: number;
        maneuver?: {
          instruction?: string;
        };
      }>;
    }>;
  }>;
}

const getMapboxToken = () => {
  const token = process.env.MAPBOX_ACCESS_TOKEN?.trim();
  if (!token || token === "pk.eyJ_YOUR_MAPBOX_TOKEN_HERE") {
    throw new Error("MAPBOX_TOKEN_MISSING");
  }
  return token;
};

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

const geocodeWithMapbox = async (
  query: string,
  token: string
): Promise<{ lat: number; lng: number; placeName: string } | null> => {
  const coords = parseCoords(query);
  if (coords) {
    return {
      lat: coords.lat,
      lng: coords.lng,
      placeName: `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
    };
  }

  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
    query
  )}.json?access_token=${encodeURIComponent(token)}&limit=1&country=bd`;

  const res = await fetch(url);
  if (!res.ok) return null;

  const data = (await res.json()) as MapboxGeocodeResponse;
  const feature = data.features?.[0];
  if (!feature) return null;

  // Mapbox returns [longitude, latitude]
  const [lng, lat] = feature.center;
  return { lat, lng, placeName: feature.place_name };
};

export const getTurfLocations = async (app: FastifyInstance, search?: string) => {
  return app.prisma.turf.findMany({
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
};

export const geocodeAndSaveTurf = async (
  app: FastifyInstance,
  turfId: string
) => {
  const token = getMapboxToken();
  const turf = await app.prisma.turf.findUnique({ where: { id: turfId } });
  if (!turf) throw new Error("TURF_NOT_FOUND");

  const geo =
    (await geocodeWithMapbox(`${turf.name}, ${turf.location}, Dhaka`, token)) ||
    (await geocodeWithMapbox(`${turf.location}, Dhaka`, token));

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
  const token = getMapboxToken();

  const turf = await app.prisma.turf.findUnique({
    where: { id: input.turfId },
  });
  if (!turf) throw new Error("TURF_NOT_FOUND");

  // 1. Resolve destination coordinates & cache on Turf
  let destLat = turf.latitude;
  let destLng = turf.longitude;
  let destLabel = `${turf.name}, ${turf.location}, Dhaka`;

  if (destLat === null || destLng === null) {
    const geoDest =
      (await geocodeWithMapbox(`${turf.name}, ${turf.location}, Dhaka`, token)) ||
      (await geocodeWithMapbox(`${turf.location}, Dhaka`, token));

    if (!geoDest) throw new Error("GEOCODE_NOT_FOUND");

    destLat = geoDest.lat;
    destLng = geoDest.lng;
    destLabel = geoDest.placeName;

    await app.prisma.turf.update({
      where: { id: turf.id },
      data: { latitude: destLat, longitude: destLng },
    });
  }

  // 2. Resolve origin coordinates via Mapbox Geocoding (or GPS coordinates)
  const geoOrigin =
    (await geocodeWithMapbox(input.origin, token)) ||
    (await geocodeWithMapbox(`${input.origin}, Dhaka`, token));

  if (!geoOrigin) throw new Error("ORIGIN_GEOCODE_NOT_FOUND");

  // 3. Call Mapbox Directions API v5 (coordinates are lng,lat!)
  const dirUrl = `https://api.mapbox.com/directions/v5/mapbox/${input.mode}/${geoOrigin.lng},${geoOrigin.lat};${destLng},${destLat}?geometries=geojson&steps=true&overview=full&access_token=${encodeURIComponent(
    token
  )}`;

  const res = await fetch(dirUrl);
  const data = (await res.json()) as MapboxDirectionsResponse;

  if (data.code !== "Ok" || !data.routes?.[0]?.legs?.[0]) {
    throw new Error("ROUTE_NOT_FOUND");
  }

  const route = data.routes[0];
  const leg = route.legs![0];

  return {
    provider: "MAPBOX_DIRECTIONS_API" as const,
    turf: { ...turf, latitude: destLat, longitude: destLng },
    origin: input.origin,
    mode: input.mode,
    route: {
      summary: leg.summary || `Mapbox ${input.mode} route`,
      distanceText: formatDistance(route.distance),
      durationText: formatDuration(route.duration),
      startAddress: geoOrigin.placeName,
      endAddress: destLabel,
      startLocation: { lat: geoOrigin.lat, lng: geoOrigin.lng },
      endLocation: { lat: destLat, lng: destLng },
      geometry: route.geometry,
      steps: (leg.steps || []).map((step, index) => ({
        stepNumber: index + 1,
        instruction: step.maneuver?.instruction || "Continue straight",
        distanceText: formatDistance(step.distance),
        durationText: formatDuration(step.duration),
      })),
    },
  };
};