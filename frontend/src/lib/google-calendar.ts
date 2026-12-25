// Adds tournament matches to Google Calendar (sign-in in the browser) or exports an .ics file.
// No server code and no database change are needed.

export type CalendarMatch = {
  id: string;
  title: string;
  startsAt: string; // ISO date-time
  venue: string | null;
  description: string;
};

type TokenResponse = {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
};

type TokenClient = { requestAccessToken: () => void };

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: TokenResponse) => void;
            error_callback?: (error: { type: string }) => void;
          }) => TokenClient;
        };
      };
    };
  }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const SCOPE = "https://www.googleapis.com/auth/calendar.events";
const GIS_SRC = "https://accounts.google.com/gsi/client";
const EVENTS_URL = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
const MATCH_MINUTES = 90;
const TIME_ZONE = "Asia/Dhaka";

// ---------- Google sign-in ----------

let gisPromise: Promise<void> | null = null;

export function loadGoogleSignIn(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("This only works in a browser."));
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!gisPromise) {
    gisPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = GIS_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        gisPromise = null;
        reject(new Error("Could not load Google sign-in. Check your internet connection."));
      };
      document.head.appendChild(script);
    });
  }
  return gisPromise;
}

let cached: { token: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  if (!CLIENT_ID) {
    throw new Error(
      "Google Client ID is missing. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID to frontend/.env.local and restart the frontend.",
    );
  }
  if (cached && Date.now() < cached.expiresAt - 60_000) return cached.token;

  await loadGoogleSignIn();
  const google = window.google;
  if (!google) throw new Error("Google sign-in is not available.");

  return new Promise<string>((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(
            new Error(
              response.error === "access_denied"
                ? "Google sign-in was cancelled, or this Google account is not on the test users list."
                : response.error_description || response.error || "Google sign-in failed.",
            ),
          );
          return;
        }
        cached = {
          token: response.access_token,
          expiresAt: Date.now() + (response.expires_in ?? 3600) * 1000,
        };
        resolve(response.access_token);
      },
      error_callback: (error) =>
        reject(new Error(error.type === "popup_closed" ? "The Google sign-in window was closed." : "Google sign-in failed.")),
    });
    client.requestAccessToken();
  });
}

// ---------- Google Calendar events ----------

// A fixed event id per match means adding the same match twice never makes a duplicate.
// Google event ids may only use 0-9 and a-v, so the match id is written as hex.
const eventId = (matchId: string) =>
  "tf" +
  Array.from(new TextEncoder().encode(matchId))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

async function readError(res: Response): Promise<string> {
  try {
    const body = await res.json();
    return body?.error?.message || `Google Calendar error (${res.status})`;
  } catch {
    return `Google Calendar error (${res.status})`;
  }
}

async function saveEvent(token: string, match: CalendarMatch): Promise<"added" | "updated"> {
  const start = new Date(match.startsAt);
  const end = new Date(start.getTime() + MATCH_MINUTES * 60_000);
  const body = {
    id: eventId(match.id),
    summary: match.title,
    description: match.description,
    location: match.venue ?? undefined,
    start: { dateTime: start.toISOString(), timeZone: TIME_ZONE },
    end: { dateTime: end.toISOString(), timeZone: TIME_ZONE },
    reminders: {
      useDefault: false,
      overrides: [
        { method: "popup", minutes: 1440 },
        { method: "popup", minutes: 30 },
      ],
    },
  };
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  let res = await fetch(EVENTS_URL, { method: "POST", headers, body: JSON.stringify(body) });

  // 409 means this match is already in the calendar (or was deleted): update it instead.
  if (res.status === 409) {
    res = await fetch(`${EVENTS_URL}/${body.id}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ ...body, status: "confirmed" }),
    });
    if (res.ok) return "updated";
  }

  if (res.status === 401) {
    cached = null;
    throw new Error("Your Google sign-in expired. Please try again.");
  }
  if (!res.ok) throw new Error(await readError(res));
  return "added";
}

export async function addMatchesToGoogleCalendar(matches: CalendarMatch[]) {
  const token = await getAccessToken();
  let added = 0;
  let updated = 0;
  for (const match of matches) {
    const result = await saveEvent(token, match);
    if (result === "added") added += 1;
    else updated += 1;
  }
  return { added, updated };
}

// ---------- .ics file (works with any calendar app, no sign-in) ----------

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

export function downloadIcs(matches: CalendarMatch[], fileName: string) {
  const stamp = icsDate(new Date());
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Turfon//Tournament fixtures//EN", "CALSCALE:GREGORIAN"];

  for (const match of matches) {
    const start = new Date(match.startsAt);
    const end = new Date(start.getTime() + MATCH_MINUTES * 60_000);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${match.id}@turfon`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsDate(start)}`,
      `DTEND:${icsDate(end)}`,
      `SUMMARY:${icsText(match.title)}`,
      `DESCRIPTION:${icsText(match.description)}`,
    );
    if (match.venue) lines.push(`LOCATION:${icsText(match.venue)}`);
    lines.push(
      "BEGIN:VALARM",
      "TRIGGER:-PT30M",
      "ACTION:DISPLAY",
      "DESCRIPTION:Match reminder",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");

  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}