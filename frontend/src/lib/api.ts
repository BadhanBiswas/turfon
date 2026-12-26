
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export const DEMO_USER_KEY = "turfon-demo-user-id";

// Temporary demo authentication for existing features
const authHeaders = (): Record<string, string> => {
    if (typeof window === "undefined") return {};

    const id = window.localStorage.getItem(DEMO_USER_KEY);

    return id ? { "x-demo-user-id": id } : {};
};

async function request<T>(
    path: string,
    init: RequestInit = {},
    useDemoAuth = true
): Promise<T> {
    const res = await fetch(`${API_URL}${path}`, {
        cache: "no-store",
        credentials: "include",
        ...init,
        headers: {
            ...(init.body ? { "Content-Type": "application/json" } : {}),
            ...(useDemoAuth ? authHeaders() : {}),
            ...init.headers,
        },
    });

    const body = await res.json();

    if (!res.ok) {
        const e = body?.error;
        throw new Error(
            (typeof e === "string" ? e : e?.message) ||
            body?.message ||
            "Request failed"
        );
    }

    if (
        body &&
        typeof body === "object" &&
        !Array.isArray(body) &&
        "success" in body
    ) {
        if (!body.success) {
            throw new Error(body.error || body.message || "Request failed");
        }

        return ("data" in body ? body.data : body) as T;
    }

    return body as T;
}

// Existing APIs: continue using demo authentication for now
export const apiGet = <T,>(path: string) =>
    request<T>(path);

export const apiSend = <T,>(
    method: string,
    path: string,
    payload: unknown
) =>
    request<T>(path, {
        method,
        body: JSON.stringify(payload),
    });

// Authentication APIs: use JWT cookies, not demo headers
export const authSend = <T,>(
    path: string,
    payload?: unknown
) =>
    request<T>(
        path,
        {
            method: "POST",
            ...(payload !== undefined
                ? { body: JSON.stringify(payload) }
                : {}),
        },
        false
    );

export const authGet = <T,>(path: string) =>
    request<T>(path, {}, false);

export const authPut = <T,>(
    path: string,
    payload: unknown
) =>
    request<T>(
        path,
        {
            method: "PUT",
            body: JSON.stringify(payload),
        },
        false
    );

// PATCH requests using JWT authentication
export const authPatch = <T,>(
    path: string,
    payload: unknown
) =>
    request<T>(
        path,
        {
            method: "PATCH",
            body: JSON.stringify(payload),
        },
        false
    );

// Upload files using JWT authentication
export const authUpload = async <T,>(
    path: string,
    payload: FormData
): Promise<T> => {
    const res = await fetch(`${API_URL}${path}`, {
        method: "POST",
        body: payload,
        cache: "no-store",
        credentials: "include",
    });

    const body = await res.json();

    if (!res.ok || body?.success === false) {
        throw new Error(
            body?.error || body?.message || "Upload failed"
        );
    }

    return body as T;
};
