export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

export class ApiError extends Error {
  status: number;
  code: string;
  details: Record<string, unknown>;

  constructor(status: number, code: string, message: string, details: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem("ftb_access");
}

export function setSessionTokens(access: string, refresh: string) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem("ftb_access", access);
  sessionStorage.setItem("ftb_refresh", refresh);
}

export function clearSessionTokens() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem("ftb_access");
  sessionStorage.removeItem("ftb_refresh");
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
  auth = true
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (auth) {
    const token = getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  let resp = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  // Attempt one silent refresh on 401 when refresh token exists
  if (resp.status === 401 && auth && typeof window !== "undefined") {
    const refresh = sessionStorage.getItem("ftb_refresh");
    if (refresh) {
      const rResp = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
        credentials: "include",
      });
      if (rResp.ok) {
        const rData = await rResp.json();
        setSessionTokens(rData.access, rData.refresh);
        headers.set("Authorization", `Bearer ${rData.access}`);
        resp = await fetch(`${API_BASE}${path}`, {
          ...options,
          headers,
          credentials: "include",
        });
      } else {
        clearSessionTokens();
      }
    }
  }

  if (resp.status === 204) return undefined as T;

  const contentType = resp.headers.get("content-type") || "";
  if (!resp.ok) {
    let message = `Request failed (${resp.status})`;
    let code = "HTTP_ERROR";
    let details: Record<string, unknown> = {};
    if (contentType.includes("application/json")) {
      const body = await resp.json().catch(() => ({}));
      if (body?.error) {
        message = body.error.message || message;
        code = body.error.code || code;
        details = body.error.details || {};
      }
    }
    throw new ApiError(resp.status, code, message, details);
  }

  if (contentType.includes("application/json")) {
    return (await resp.json()) as T;
  }
  return (await resp.text()) as unknown as T;
}
