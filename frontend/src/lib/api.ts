const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export const DEMO_USER_KEY = "turfon-demo-user-id";

// Temporary stand-in for auth: the selected demo user is sent with every request.
const authHeaders = (): Record<string, string> => {
  if (typeof window === "undefined") return {};
  const id = window.localStorage.getItem(DEMO_USER_KEY);
  return id ? { "x-demo-user-id": id } : {};
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    cache: "no-store",
    ...init,
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...authHeaders(),
    },
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body?.message || "Request failed");
  if (body && typeof body === "object" && !Array.isArray(body) && "success" in body) {
    if (!body.success) throw new Error(body.message || "Request failed");
    return body.data as T;
  }
  return body as T;
}

export const apiGet = <T,>(path: string) => request<T>(path);

export const apiSend = <T,>(method: "POST" | "PATCH", path: string, payload: unknown) =>
  request<T>(path, { method, body: JSON.stringify(payload) });